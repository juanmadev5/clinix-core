using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.MedicCorridorAssignments;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Queue;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Appointments;

public sealed class AppointmentService(
    IAppointmentRepository appointmentRepository,
    IPatientRepository patientRepository,
    IMedicScheduleRepository medicScheduleRepository,
    IMedicSpecialtyRepository medicSpecialtyRepository,
    IUserRepository userRepository,
    IMedicCorridorAssignmentRepository medicCorridorAssignmentRepository,
    IAppointmentAccessGuard appointmentAccessGuard,
    IAppointmentResponseBuilder appointmentResponseBuilder,
    IQueueNotifier queueNotifier,
    IAuditLogger auditLogger,
    TimeProvider timeProvider) : IAppointmentService
{
    public async Task<AppointmentResponse> CreateAppointmentAsync(
        CreateAppointmentRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await appointmentAccessGuard.EnsureCanManageAsync(actingUserRole, cancellationToken);

        var patient = await patientRepository.FindByIdAsync(request.PatientId, cancellationToken)
            ?? throw new PatientNotFoundException();

        await EnsureMedicIsBookableAsync(request.MedicId, cancellationToken);

        var medicSpecialty = await medicSpecialtyRepository.FindByMedicAndSpecialtyAsync(request.MedicId, request.SpecialtyId, cancellationToken)
            ?? throw new MedicSpecialtyNotEnabledException();

        var requestedDate = request.Date!.Value;
        var requestedStartTime = request.StartTime!.Value;

        var (startTime, endTime) = await ValidateSlotAsync(
            request.MedicId,
            requestedDate,
            requestedStartTime,
            medicSpecialty.ConsultationDurationMinutes,
            excludeAppointmentId: null,
            cancellationToken);

        var newAppointment = new Appointment(
            Guid.NewGuid(),
            patient.Id,
            request.MedicId,
            request.SpecialtyId,
            requestedDate,
            startTime,
            endTime,
            AppointmentStatus.Scheduled,
            actingUserId,
            DateTimeOffset.UtcNow);

        await appointmentRepository.AddAsync(newAppointment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.AppointmentBooked, actingUserId, actingUserRole, newAppointment.Id, AuditTargetTypes.Appointment));

        return await BuildResponseAsync(newAppointment, cancellationToken);
    }

    public async Task<AppointmentListResponse> ListAppointmentsAsync(
        AppointmentListRequest request,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var effectiveMedicId = await ResolveEffectiveMedicIdAsync(request.MedicId, actingUserId, actingUserRole, cancellationToken);
        var filter = new AppointmentListFilter(
            effectiveMedicId,
            request.PatientId,
            request.Status,
            request.From,
            request.To,
            ChooseListOrder(request));

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var appointments = await appointmentRepository.ListAsync(filter, safePage, safePageSize, cancellationToken);
        var totalCount = await appointmentRepository.CountAsync(filter, cancellationToken);

        var items = await appointmentResponseBuilder.BuildAsync(appointments, cancellationToken);

        var canManage = await appointmentAccessGuard.CanManageAsync(actingUserRole, cancellationToken);
        return new AppointmentListResponse(items, safePage, safePageSize, totalCount, canManage);
    }

    public async Task<AppointmentResponse> CancelAppointmentAsync(
        Guid appointmentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await appointmentAccessGuard.EnsureCanManageAsync(actingUserRole, cancellationToken);

        var appointment = await appointmentRepository.FindByIdAsync(appointmentId, cancellationToken)
            ?? throw new AppointmentNotFoundException();

        if (appointment.Status == AppointmentStatus.Cancelled)
        {
            throw new AppointmentAlreadyCancelledException();
        }

        appointment.Cancel();
        await appointmentRepository.UpdateAsync(appointment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.AppointmentCancelled, actingUserId, actingUserRole, appointment.Id, AuditTargetTypes.Appointment));

        return await BuildResponseAsync(appointment, cancellationToken);
    }

    public async Task<AppointmentResponse> RescheduleAppointmentAsync(
        Guid appointmentId,
        RescheduleAppointmentRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await appointmentAccessGuard.EnsureCanManageAsync(actingUserRole, cancellationToken);

        var appointment = await appointmentRepository.FindByIdAsync(appointmentId, cancellationToken)
            ?? throw new AppointmentNotFoundException();

        if (appointment.Status == AppointmentStatus.Cancelled)
        {
            throw new AppointmentAlreadyCancelledException();
        }

        var medicSpecialty = await medicSpecialtyRepository.FindByMedicAndSpecialtyAsync(appointment.MedicId, appointment.SpecialtyId, cancellationToken)
            ?? throw new MedicSpecialtyNotEnabledException();

        var requestedDate = request.Date!.Value;
        var requestedStartTime = request.StartTime!.Value;

        var (startTime, endTime) = await ValidateSlotAsync(
            appointment.MedicId,
            requestedDate,
            requestedStartTime,
            medicSpecialty.ConsultationDurationMinutes,
            appointment.Id,
            cancellationToken);

        appointment.Reschedule(requestedDate, startTime, endTime);
        await appointmentRepository.UpdateAsync(appointment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.AppointmentRescheduled, actingUserId, actingUserRole, appointment.Id, AuditTargetTypes.Appointment));

        return await BuildResponseAsync(appointment, cancellationToken);
    }

    public async Task<AppointmentResponse> CallNextPatientAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        if (actingUserId != medicId)
        {
            throw new QueueActionNotAllowedException();
        }

        var alreadyInProgress = await appointmentRepository.FindInProgressByMedicAsync(medicId, cancellationToken);
        if (alreadyInProgress is not null)
        {
            throw new MedicAlreadyAttendingException();
        }

        var today = DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);
        var waitingAppointments = await appointmentRepository.ListScheduledForTodayByMedicAsync(medicId, today, cancellationToken);
        var nextAppointment = waitingAppointments.FirstOrDefault()
            ?? throw new NoAppointmentWaitingException();

        nextAppointment.StartConsultation();
        await appointmentRepository.UpdateAsync(nextAppointment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.QueuePatientCalled, actingUserId, actingUserRole, nextAppointment.Id, AuditTargetTypes.Appointment));
        await PublishQueueEventAsync(nextAppointment, QueueEventType.PatientCalled, cancellationToken);

        return await BuildResponseAsync(nextAppointment, cancellationToken);
    }

    public async Task<AppointmentResponse> CompleteAppointmentAsync(Guid appointmentId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var appointment = await appointmentRepository.FindByIdAsync(appointmentId, cancellationToken)
            ?? throw new AppointmentNotFoundException();

        if (appointment.MedicId != actingUserId)
        {
            throw new QueueActionNotAllowedException();
        }

        if (appointment.Status != AppointmentStatus.InProgress)
        {
            throw new AppointmentNotInProgressException();
        }

        appointment.CompleteConsultation();
        await appointmentRepository.UpdateAsync(appointment, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.QueueAppointmentCompleted, actingUserId, actingUserRole, appointment.Id, AuditTargetTypes.Appointment));
        await PublishQueueEventAsync(appointment, QueueEventType.AppointmentCompleted, cancellationToken);

        return await BuildResponseAsync(appointment, cancellationToken);
    }

    /// <summary>
    /// Resolves the médico's current corridor assignment, médico name, and patient name, then
    /// publishes the real-time announcement - everything the eventual frontend needs for its own
    /// text-to-speech, nothing else. Silently does nothing if the médico isn't currently assigned
    /// to a corridor (no screen is watching them) or has no consulting room number (nothing to
    /// announce) - neither is an error, just nothing to broadcast.
    /// </summary>
    private async Task PublishQueueEventAsync(Appointment appointment, QueueEventType eventType, CancellationToken cancellationToken)
    {
        var assignment = await medicCorridorAssignmentRepository.FindByMedicAsync(appointment.MedicId, cancellationToken);
        if (assignment is null)
        {
            return;
        }

        var medic = await userRepository.FindByIdAsync(appointment.MedicId, cancellationToken);
        if (medic?.ConsultingRoomNumber is not { } consultingRoomNumber)
        {
            return;
        }

        var patient = await patientRepository.FindByIdAsync(appointment.PatientId, cancellationToken);
        if (patient is null)
        {
            return;
        }

        var notification = new QueueNotification(
            eventType, appointment.Id, medic.Id, $"{medic.FirstName} {medic.LastName}", patient.Id, patient.FullName, consultingRoomNumber);

        await queueNotifier.PublishAsync(assignment.CorridorId, notification, cancellationToken);
    }

    public async Task<PagedResponse<MedicSummaryResponse>> ListMedicsBySpecialtyAsync(Guid specialtyId, int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var medicIds = await medicSpecialtyRepository.ListMedicIdsBySpecialtyAsync(specialtyId, safePage, safePageSize, cancellationToken);
        var totalCount = await medicSpecialtyRepository.CountMedicsBySpecialtyAsync(specialtyId, cancellationToken);

        var medics = await userRepository.FindByIdsAsync(medicIds, cancellationToken);
        var medicsById = medics.ToDictionary(medic => medic.Id);

        var items = medicIds
            .Select(medicId => new MedicSummaryResponse(medicId, medicsById[medicId].FirstName, medicsById[medicId].LastName))
            .ToList();

        return new PagedResponse<MedicSummaryResponse>(items, safePage, safePageSize, totalCount);
    }

    public async Task<PagedResponse<TimeOnly>> GetAvailableSlotsAsync(
        Guid medicId,
        Guid specialtyId,
        DateOnly date,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await EnsureMedicIsBookableAsync(medicId, cancellationToken);

        var medicSpecialty = await medicSpecialtyRepository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, cancellationToken)
            ?? throw new MedicSpecialtyNotEnabledException();

        var scheduleBlocksForDay = await GetScheduleBlocksForDayAsync(medicId, date, cancellationToken);
        var bookedSlots = await GetBookedSlotsAsync(medicId, date, excludeAppointmentId: null, cancellationToken);

        var availableSlots = AppointmentSlotCalculator.CalculateAvailableSlots(scheduleBlocksForDay, medicSpecialty.ConsultationDurationMinutes, bookedSlots);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var pagedSlots = availableSlots.Skip((safePage - 1) * safePageSize).Take(safePageSize).ToList();

        return new PagedResponse<TimeOnly>(pagedSlots, safePage, safePageSize, availableSlots.Count);
    }

    /// <summary>
    /// Confirms the requested start time both aligns to the médico's schedule/duration grid for
    /// the requested date (otherwise <see cref="InvalidAppointmentSlotException"/>, an off-grid
    /// time) and isn't already occupied by another active appointment (otherwise
    /// <see cref="AppointmentSlotUnavailableException"/>) - excluding
    /// <paramref name="excludeAppointmentId"/>'s own current slot from that occupancy check, since
    /// a reschedule re-validates against every other appointment, not its own previous slot.
    /// Returns the exact start/end time to persist, snapshotting the duration used.
    /// </summary>
    private async Task<(TimeOnly StartTime, TimeOnly EndTime)> ValidateSlotAsync(
        Guid medicId,
        DateOnly date,
        TimeOnly requestedStartTime,
        int consultationDurationMinutes,
        Guid? excludeAppointmentId,
        CancellationToken cancellationToken)
    {
        var scheduleBlocksForDay = await GetScheduleBlocksForDayAsync(medicId, date, cancellationToken);

        var gridSlots = AppointmentSlotCalculator.CalculateAvailableSlots(scheduleBlocksForDay, consultationDurationMinutes, bookedSlots: []);
        if (!gridSlots.Contains(requestedStartTime))
        {
            throw new InvalidAppointmentSlotException();
        }

        var bookedSlots = await GetBookedSlotsAsync(medicId, date, excludeAppointmentId, cancellationToken);
        var availableSlots = AppointmentSlotCalculator.CalculateAvailableSlots(scheduleBlocksForDay, consultationDurationMinutes, bookedSlots);
        if (!availableSlots.Contains(requestedStartTime))
        {
            throw new AppointmentSlotUnavailableException();
        }

        var endTime = TimeOnly.FromTimeSpan(requestedStartTime.ToTimeSpan() + TimeSpan.FromMinutes(consultationDurationMinutes));
        return (requestedStartTime, endTime);
    }

    /// <summary>
    /// Confirms <paramref name="medicId"/> resolves to an existing, active médico account - a
    /// deactivated médico must never be bookable for a new appointment, nor show up with available
    /// slots, even though their already-enabled specialties/schedule rows aren't deleted. Not
    /// applied to cancel/reschedule of an appointment that already exists - those act on a
    /// historical booking, not on discovering a new one, and reception must still be able to
    /// cancel/reschedule a patient's appointment with a médico who has since left.
    /// </summary>
    private async Task EnsureMedicIsBookableAsync(Guid medicId, CancellationToken cancellationToken)
    {
        var medic = await userRepository.FindByIdAsync(medicId, cancellationToken);
        if (medic is null || medic.Role != Role.Medic || !medic.IsActive)
        {
            throw new MedicNotFoundException();
        }
    }

    private async Task<IReadOnlyList<MedicScheduleBlock>> GetScheduleBlocksForDayAsync(Guid medicId, DateOnly date, CancellationToken cancellationToken)
    {
        var schedule = await medicScheduleRepository.GetScheduleAsync(medicId, cancellationToken);
        return schedule.Where(block => block.DayOfWeek == date.DayOfWeek).ToList();
    }

    private async Task<IReadOnlyList<(TimeOnly StartTime, TimeOnly EndTime)>> GetBookedSlotsAsync(
        Guid medicId,
        DateOnly date,
        Guid? excludeAppointmentId,
        CancellationToken cancellationToken)
    {
        var activeAppointments = await appointmentRepository.ListActiveByMedicAndDateAsync(medicId, date, cancellationToken);

        return activeAppointments
            .Where(appointment => appointment.Id != excludeAppointmentId)
            .Select(appointment => (appointment.StartTime, appointment.EndTime))
            .ToList();
    }

    /// <summary>
    /// Resolves which médico a caller may filter appointments by: Reception may request any (or
    /// none, meaning every médico); Medic is always scoped to their own id regardless of what was
    /// requested; Special is always scoped to the médico who created their own account - resolved
    /// via that account's own CreatedBy, the same field every account's creation already traces
    /// back through, rather than a new dedicated field.
    /// </summary>
    private async Task<Guid?> ResolveEffectiveMedicIdAsync(Guid? requestedMedicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        if (actingUserRole == Role.Medic)
        {
            return actingUserId;
        }

        if (actingUserRole == Role.Special)
        {
            var actingSpecialAccount = await userRepository.FindByIdAsync(actingUserId, cancellationToken);
            return actingSpecialAccount?.CreatedBy;
        }

        return requestedMedicId;
    }

    /// <summary>
    /// A caller that bounds the list by date (either end) is reading an agenda, so it gets
    /// date/start-time order; a caller with no date bound keeps the original newest-booking-first
    /// order, where chronological order would bury recent bookings behind the oldest history.
    /// </summary>
    private static AppointmentListOrder ChooseListOrder(AppointmentListRequest request)
    {
        if (request.From is null && request.To is null)
        {
            return AppointmentListOrder.MostRecentlyCreatedFirst;
        }

        return AppointmentListOrder.EarliestScheduledFirst;
    }

    private async Task<AppointmentResponse> BuildResponseAsync(Appointment appointment, CancellationToken cancellationToken)
    {
        var responses = await appointmentResponseBuilder.BuildAsync([appointment], cancellationToken);
        return responses.Single();
    }
}
