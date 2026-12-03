using ClinixCore.Application.Appointments;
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
using Moq;

namespace ClinixCore.Application.Tests.Appointments;

public sealed class AppointmentServiceTests
{
    private readonly Mock<IAppointmentRepository> _appointmentRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IMedicScheduleRepository> _medicScheduleRepositoryMock = new();
    private readonly Mock<IMedicSpecialtyRepository> _medicSpecialtyRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IMedicCorridorAssignmentRepository> _medicCorridorAssignmentRepositoryMock = new();
    private readonly Mock<IAppointmentAccessGuard> _appointmentAccessGuardMock = new();
    private readonly Mock<IAppointmentResponseBuilder> _appointmentResponseBuilderMock = new();
    private readonly Mock<IQueueNotifier> _queueNotifierMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly FakeTimeProvider _timeProvider = new();
    private readonly AppointmentService _sut;

    public AppointmentServiceTests()
    {
        _sut = new AppointmentService(
            _appointmentRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _medicScheduleRepositoryMock.Object,
            _medicSpecialtyRepositoryMock.Object,
            _userRepositoryMock.Object,
            _medicCorridorAssignmentRepositoryMock.Object,
            _appointmentAccessGuardMock.Object,
            _appointmentResponseBuilderMock.Object,
            _queueNotifierMock.Object,
            _auditLoggerMock.Object,
            _timeProvider);

        // No médico is assigned to a corridor by default, so queue-event publishing is a no-op
        // unless a test explicitly sets one up - keeps the bulk of this suite unconcerned with it.
        _medicCorridorAssignmentRepositoryMock
            .Setup(repository => repository.FindByMedicAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((MedicCorridorAssignment?)null);

        // Name resolution is AppointmentResponseBuilder's own concern (covered by its own tests);
        // here it just maps each appointment through with placeholder names, so this suite's
        // assertions on ids/dates/status keep reflecting what AppointmentService itself produced.
        _appointmentResponseBuilderMock
            .Setup(builder => builder.BuildAsync(It.IsAny<IReadOnlyList<Appointment>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((IReadOnlyList<Appointment> appointments, CancellationToken _) =>
                appointments.Select(PlaceholderNamedResponse).ToList());
    }

    private static AppointmentResponse PlaceholderNamedResponse(Appointment appointment) =>
        new(
            appointment.Id,
            appointment.PatientId,
            "Patient Name",
            appointment.MedicId,
            "Medic First",
            "Medic Last",
            appointment.SpecialtyId,
            "Specialty Name",
            appointment.Date,
            appointment.StartTime,
            appointment.EndTime,
            appointment.Status);

    // A Monday far enough in the future that "must not be in the past" never trips in this suite.
    private static readonly DateOnly FutureMonday = NextMonday();

    private static DateOnly NextMonday()
    {
        var candidate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
        while (candidate.DayOfWeek != DayOfWeek.Monday)
        {
            candidate = candidate.AddDays(1);
        }

        return candidate;
    }

    /// <summary>
    /// A minimal, deterministic <see cref="TimeProvider"/> stand-in - this suite only ever needs
    /// <see cref="GetUtcNow"/>, never the timer-related members a full mocking framework would
    /// otherwise force overriding too.
    /// </summary>
    private sealed class FakeTimeProvider : TimeProvider
    {
        public DateTimeOffset UtcNow { get; set; } = DateTimeOffset.UtcNow;

        public override DateTimeOffset GetUtcNow() => UtcNow;
    }

    private static Patient ExistingPatient(Guid id) => new(id, "Jane Doe", "DOC-001", new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static User ActiveMedic(Guid id) => new(id, "Mark", "Medic", "mark@example.com", "hash", Role.Medic, createdBy: null, isActive: true);

    private static MedicSpecialty Enablement(Guid medicId, Guid specialtyId, int durationMinutes) => new(Guid.NewGuid(), medicId, specialtyId, durationMinutes);

    private static MedicScheduleBlock MondayBlock(Guid medicId, string startTime, string endTime) =>
        new(Guid.NewGuid(), medicId, DayOfWeek.Monday, TimeOnly.Parse(startTime), TimeOnly.Parse(endTime));

    private void AllowManaging() =>
        _appointmentAccessGuardMock
            .Setup(guard => guard.EnsureCanManageAsync(It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

    [Fact]
    public async Task Given_AccessGuardRejects_When_CreateAppointmentAsync_Then_PropagatesWithoutFurtherChecks()
    {
        // Given
        _appointmentAccessGuardMock
            .Setup(guard => guard.EnsureCanManageAsync(It.IsAny<Role>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AppointmentActionNotAllowedException());
        var request = new CreateAppointmentRequest(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentActionNotAllowedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PatientDoesNotExist_When_CreateAppointmentAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        AllowManaging();
        var patientId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);
        var request = new CreateAppointmentRequest(patientId, Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }

    [Fact]
    public async Task Given_MedicDoesNotHaveSpecialtyEnabled_When_CreateAppointmentAsync_Then_ThrowsMedicSpecialtyNotEnabledException()
    {
        // Given
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(ActiveMedic(medicId));
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((MedicSpecialty?)null);
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicSpecialtyNotEnabledException>(act);
    }

    [Fact]
    public async Task Given_RequestedStartTimeIsOffGrid_When_CreateAppointmentAsync_Then_ThrowsInvalidAppointmentSlotException()
    {
        // Given - the médico's only Monday block is 09:00-10:00 in 30-minute slots; 09:10 doesn't
        // align to that grid.
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(ActiveMedic(medicId));
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Enablement(medicId, specialtyId, 30));
        _medicScheduleRepositoryMock
            .Setup(repository => repository.GetScheduleAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([MondayBlock(medicId, "09:00", "10:00")]);
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:10"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidAppointmentSlotException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_RequestedSlotIsGridValidButAlreadyBooked_When_CreateAppointmentAsync_Then_ThrowsAppointmentSlotUnavailableException()
    {
        // Given - 09:00 is a valid grid slot, but another active appointment already occupies it.
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(ActiveMedic(medicId));
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Enablement(medicId, specialtyId, 30));
        _medicScheduleRepositoryMock
            .Setup(repository => repository.GetScheduleAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([MondayBlock(medicId, "09:00", "10:00")]);
        var existingAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListActiveByMedicAndDateAsync(medicId, FutureMonday, It.IsAny<CancellationToken>()))
            .ReturnsAsync([existingAppointment]);
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentSlotUnavailableException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_ValidRequest_When_CreateAppointmentAsync_Then_PersistsAppointmentWithSnapshottedEndTimeAndReturnsIt()
    {
        // Given
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync(ActiveMedic(medicId));
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Enablement(medicId, specialtyId, 30));
        _medicScheduleRepositoryMock
            .Setup(repository => repository.GetScheduleAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([MondayBlock(medicId, "09:00", "10:00")]);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListActiveByMedicAndDateAsync(medicId, FutureMonday, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        Appointment? persistedAppointment = null;
        _appointmentRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()))
            .Callback<Appointment, CancellationToken>((appointment, _) => persistedAppointment = appointment)
            .Returns(Task.CompletedTask);
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"));
        var actingUserId = Guid.NewGuid();

        // When
        var response = await _sut.CreateAppointmentAsync(request, actingUserId, Role.Reception, CancellationToken.None);

        // Then
        Assert.NotNull(persistedAppointment);
        Assert.Equal(TimeOnly.Parse("09:00"), persistedAppointment!.StartTime);
        Assert.Equal(TimeOnly.Parse("09:30"), persistedAppointment.EndTime);
        Assert.Equal(AppointmentStatus.Scheduled, persistedAppointment.Status);
        Assert.Equal(TimeOnly.Parse("09:30"), response.EndTime);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.AppointmentBooked
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Reception
                && auditEvent.TargetId == persistedAppointment.Id
                && auditEvent.TargetType == AuditTargetTypes.Appointment)),
            Times.Once);
    }

    [Fact]
    public async Task Given_MedicIdDoesNotResolveToAnExistingAccount_When_CreateAppointmentAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
        _medicSpecialtyRepositoryMock.Verify(
            repository => repository.FindByMedicAndSpecialtyAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_MedicHasBeenDeactivated_When_CreateAppointmentAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given - a deactivated médico must never be bookable for a new appointment, even though
        // their specialty enablement row is still there.
        AllowManaging();
        var patientId = Guid.NewGuid();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User(medicId, "Mark", "Medic", "mark@example.com", "hash", Role.Medic, createdBy: null, isActive: false));
        var request = new CreateAppointmentRequest(patientId, medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"));

        // When
        var act = () => _sut.CreateAppointmentAsync(request, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
    }

    [Fact]
    public async Task Given_MedicIdDoesNotResolveToAnExistingAccount_When_GetAvailableSlotsAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);

        // When
        var act = () => _sut.GetAvailableSlotsAsync(medicId, specialtyId, FutureMonday, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
        _medicSpecialtyRepositoryMock.Verify(
            repository => repository.FindByMedicAndSpecialtyAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_MedicHasBeenDeactivated_When_GetAvailableSlotsAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given - a deactivated médico must never show up with available slots, even though their
        // specialty enablement/schedule rows are still there.
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User(medicId, "Mark", "Medic", "mark@example.com", "hash", Role.Medic, createdBy: null, isActive: false));

        // When
        var act = () => _sut.GetAvailableSlotsAsync(medicId, specialtyId, FutureMonday, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
    }

    [Fact]
    public async Task Given_AppointmentDoesNotExist_When_CancelAppointmentAsync_Then_ThrowsAppointmentNotFoundException()
    {
        // Given
        AllowManaging();
        var appointmentId = Guid.NewGuid();
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointmentId, It.IsAny<CancellationToken>())).ReturnsAsync((Appointment?)null);

        // When
        var act = () => _sut.CancelAppointmentAsync(appointmentId, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentNotFoundException>(act);
    }

    [Fact]
    public async Task Given_AppointmentAlreadyCancelled_When_CancelAppointmentAsync_Then_ThrowsAppointmentAlreadyCancelledException()
    {
        // Given
        AllowManaging();
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Cancelled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);

        // When
        var act = () => _sut.CancelAppointmentAsync(appointment.Id, Guid.NewGuid(), Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentAlreadyCancelledException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ScheduledAppointment_When_CancelAppointmentAsync_Then_UpdatesStatusToCancelled()
    {
        // Given
        AllowManaging();
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(appointment, It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        var actingUserId = Guid.NewGuid();

        // When
        var response = await _sut.CancelAppointmentAsync(appointment.Id, actingUserId, Role.Reception, CancellationToken.None);

        // Then
        Assert.Equal(AppointmentStatus.Cancelled, response.Status);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(appointment, It.IsAny<CancellationToken>()), Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.AppointmentCancelled
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Reception
                && auditEvent.TargetId == appointment.Id
                && auditEvent.TargetType == AuditTargetTypes.Appointment)),
            Times.Once);
    }

    [Fact]
    public async Task Given_ReschedulingToItsOwnCurrentSlot_When_RescheduleAppointmentAsync_Then_IsAllowed()
    {
        // Given - the appointment's own existing slot must not count as "already booked" against
        // itself when rescheduling back onto the same slot.
        AllowManaging();
        var medicId = Guid.NewGuid();
        var specialtyId = Guid.NewGuid();
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, specialtyId, FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);
        _medicSpecialtyRepositoryMock
            .Setup(repository => repository.FindByMedicAndSpecialtyAsync(medicId, specialtyId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Enablement(medicId, specialtyId, 30));
        _medicScheduleRepositoryMock
            .Setup(repository => repository.GetScheduleAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([MondayBlock(medicId, "09:00", "10:00")]);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListActiveByMedicAndDateAsync(medicId, FutureMonday, It.IsAny<CancellationToken>()))
            .ReturnsAsync([appointment]);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(appointment, It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        var request = new RescheduleAppointmentRequest(FutureMonday, TimeOnly.Parse("09:00"));
        var actingUserId = Guid.NewGuid();

        // When
        var response = await _sut.RescheduleAppointmentAsync(appointment.Id, request, actingUserId, Role.Reception, CancellationToken.None);

        // Then
        Assert.Equal(TimeOnly.Parse("09:00"), response.StartTime);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.AppointmentRescheduled
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Reception
                && auditEvent.TargetId == appointment.Id
                && auditEvent.TargetType == AuditTargetTypes.Appointment)),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingRoleIsMedic_When_ListAppointmentsAsync_Then_FilterIsForcedToOwnMedicIdRegardlessOfRequested()
    {
        // Given
        var actingMedicId = Guid.NewGuid();
        var someoneElsesMedicId = Guid.NewGuid();
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        var request = new AppointmentListRequest(someoneElsesMedicId, PatientId: null, Status: null, From: null, To: null);

        // When
        await _sut.ListAppointmentsAsync(request, actingMedicId, Role.Medic, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        _appointmentRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<AppointmentListFilter>(filter => filter.MedicId == actingMedicId),
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingRoleIsSpecial_When_ListAppointmentsAsync_Then_FilterIsForcedToCreatingMedicId()
    {
        // Given
        var actingSpecialId = Guid.NewGuid();
        var creatingMedicId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(actingSpecialId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User(actingSpecialId, "Sam", "Special", "special@example.com", "hash", Role.Special, creatingMedicId));
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        var request = new AppointmentListRequest(MedicId: null, PatientId: null, Status: null, From: null, To: null);

        // When
        await _sut.ListAppointmentsAsync(request, actingSpecialId, Role.Special, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        _appointmentRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<AppointmentListFilter>(filter => filter.MedicId == creatingMedicId),
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingRoleIsReception_When_ListAppointmentsAsync_Then_RequestedMedicIdFilterIsHonored()
    {
        // Given
        var requestedMedicId = Guid.NewGuid();
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        var request = new AppointmentListRequest(requestedMedicId, PatientId: null, Status: null, From: null, To: null);

        // When
        await _sut.ListAppointmentsAsync(request, Guid.NewGuid(), Role.Reception, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        _appointmentRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<AppointmentListFilter>(filter => filter.MedicId == requestedMedicId),
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingRoleIsMedicFilteringByPatientAndStatus_When_ListAppointmentsAsync_Then_BothFiltersNarrowTheOwnMedicScopeRatherThanReplacingIt()
    {
        // Given
        var actingMedicId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        var request = new AppointmentListRequest(MedicId: null, patientId, AppointmentStatus.InProgress, From: null, To: null);

        // When
        await _sut.ListAppointmentsAsync(request, actingMedicId, Role.Medic, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        _appointmentRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<AppointmentListFilter>(filter =>
                    filter.MedicId == actingMedicId
                    && filter.PatientId == patientId
                    && filter.Status == AppointmentStatus.InProgress),
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()),
            Times.Once);
        _appointmentRepositoryMock.Verify(
            repository => repository.CountAsync(
                It.Is<AppointmentListFilter>(filter =>
                    filter.MedicId == actingMedicId
                    && filter.PatientId == patientId
                    && filter.Status == AppointmentStatus.InProgress),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    public static TheoryData<DateOnly?, DateOnly?, AppointmentListOrder> ListOrderCases => new()
    {
        { null, null, AppointmentListOrder.MostRecentlyCreatedFirst },
        { new DateOnly(2026, 12, 2), null, AppointmentListOrder.EarliestScheduledFirst },
        { null, new DateOnly(2026, 12, 2), AppointmentListOrder.EarliestScheduledFirst },
        { new DateOnly(2026, 12, 2), new DateOnly(2026, 12, 2), AppointmentListOrder.EarliestScheduledFirst }
    };

    [Theory]
    [MemberData(nameof(ListOrderCases))]
    public async Task Given_DateBounds_When_ListAppointmentsAsync_Then_OrdersChronologicallyOnlyWhenEitherBoundIsGiven(
        DateOnly? from, DateOnly? to, AppointmentListOrder expectedOrder)
    {
        // Given
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        var request = new AppointmentListRequest(MedicId: null, PatientId: null, Status: null, from, to);

        // When
        await _sut.ListAppointmentsAsync(request, Guid.NewGuid(), Role.Reception, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        _appointmentRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<AppointmentListFilter>(filter => filter.Order == expectedOrder && filter.From == from && filter.To == to),
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_APageOfAppointments_When_ListAppointmentsAsync_Then_ReturnsTheBuildersNameResolvedResponsesForThatWholePageAtOnce()
    {
        // Given
        var firstAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"),
            AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        var secondAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:30"), TimeOnly.Parse("10:00"),
            AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([firstAppointment, secondAppointment]);
        _appointmentRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<AppointmentListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(2);
        var request = new AppointmentListRequest(MedicId: null, PatientId: null, Status: null, From: null, To: null);

        _appointmentAccessGuardMock.Setup(guard => guard.CanManageAsync(Role.Reception, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var response = await _sut.ListAppointmentsAsync(request, Guid.NewGuid(), Role.Reception, page: 1, pageSize: 20, CancellationToken.None);

        // Then
        Assert.True(response.CanManageAppointments);
        Assert.Equal([firstAppointment.Id, secondAppointment.Id], response.Items.Select(item => item.AppointmentId));
        Assert.All(response.Items, item => Assert.Equal("Patient Name", item.PatientFullName));
        _appointmentResponseBuilderMock.Verify(
            builder => builder.BuildAsync(
                It.Is<IReadOnlyList<Appointment>>(appointments => appointments.Count == 2),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingMedicIdDoesNotMatchTargetMedicId_When_CallNextPatientAsync_Then_ThrowsQueueActionNotAllowedException()
    {
        // Given
        var targetMedicId = Guid.NewGuid();
        var actingMedicId = Guid.NewGuid();

        // When
        var act = () => _sut.CallNextPatientAsync(targetMedicId, actingMedicId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<QueueActionNotAllowedException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.FindInProgressByMedicAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_MedicAlreadyHasAnInProgressAppointment_When_CallNextPatientAsync_Then_ThrowsMedicAlreadyAttendingException()
    {
        // Given
        var medicId = Guid.NewGuid();
        var inProgressAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.InProgress, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(inProgressAppointment);

        // When
        var act = () => _sut.CallNextPatientAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicAlreadyAttendingException>(act);
        _appointmentRepositoryMock.Verify(
            repository => repository.ListScheduledForTodayByMedicAsync(It.IsAny<Guid>(), It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_NoScheduledAppointmentWaitsForToday_When_CallNextPatientAsync_Then_ThrowsNoAppointmentWaitingException()
    {
        // Given
        var medicId = Guid.NewGuid();
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Appointment?)null);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medicId, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        // When
        var act = () => _sut.CallNextPatientAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<NoAppointmentWaitingException>(act);
    }

    [Fact]
    public async Task Given_SeveralWaitingAppointmentsAreReturnedInTurnoOrder_When_CallNextPatientAsync_Then_StartsTheEarliestOneOnly()
    {
        // Given - ListScheduledForTodayByMedicAsync's own contract is to already return appointments
        // ordered by start time (proven against a real database in AppointmentRepositoryTests);
        // this asserts the service picks exactly the first one it's given, never a later one.
        var medicId = Guid.NewGuid();
        var earliestAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        var laterAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("10:00"), TimeOnly.Parse("10:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Appointment?)null);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medicId, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([earliestAppointment, laterAppointment]);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        // When
        var response = await _sut.CallNextPatientAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(earliestAppointment.Id, response.AppointmentId);
        Assert.Equal(AppointmentStatus.InProgress, earliestAppointment.Status);
        Assert.Equal(AppointmentStatus.Scheduled, laterAppointment.Status);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(earliestAppointment, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Given_ValidCall_When_CallNextPatientAsync_Then_AuditsTheCallWithoutLoggingNamesAndPublishesNamesToTheAssignedCorridor()
    {
        // Given
        var medicId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        var corridorId = Guid.NewGuid();
        var waitingAppointment = new Appointment(
            Guid.NewGuid(), patientId, medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Appointment?)null);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medicId, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([waitingAppointment]);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        _medicCorridorAssignmentRepositoryMock
            .Setup(repository => repository.FindByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new MedicCorridorAssignment(Guid.NewGuid(), medicId, corridorId, Guid.NewGuid(), DateTimeOffset.UtcNow));
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User(medicId, "Mark", "Medic", "mark@example.com", "hash", Role.Medic, createdBy: null, consultingRoomNumber: 7));
        _patientRepositoryMock
            .Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingPatient(patientId));

        // When
        await _sut.CallNextPatientAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then - the audit event never carries a name, only ids, per this project's standing rule.
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.QueuePatientCalled
                && auditEvent.ActorId == medicId
                && auditEvent.ActorRole == Role.Medic
                && auditEvent.TargetId == waitingAppointment.Id
                && auditEvent.TargetType == AuditTargetTypes.Appointment)),
            Times.Once);
        _queueNotifierMock.Verify(
            notifier => notifier.PublishAsync(
                corridorId,
                It.Is<QueueNotification>(notification =>
                    notification.EventType == QueueEventType.PatientCalled
                    && notification.AppointmentId == waitingAppointment.Id
                    && notification.MedicId == medicId
                    && notification.MedicFullName == "Mark Medic"
                    && notification.PatientId == patientId
                    && notification.ConsultingRoomNumber == 7),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_MedicIsNotAssignedToACorridor_When_CallNextPatientAsync_Then_SucceedsWithoutPublishingAnyNotification()
    {
        // Given - FindByMedicAsync already defaults to null in the constructor, so no screen is
        // watching this médico; the call must still succeed.
        var medicId = Guid.NewGuid();
        var waitingAppointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock
            .Setup(repository => repository.FindInProgressByMedicAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Appointment?)null);
        _appointmentRepositoryMock
            .Setup(repository => repository.ListScheduledForTodayByMedicAsync(medicId, It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([waitingAppointment]);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        // When
        var response = await _sut.CallNextPatientAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(AppointmentStatus.InProgress, response.Status);
        _queueNotifierMock.Verify(
            notifier => notifier.PublishAsync(It.IsAny<Guid>(), It.IsAny<QueueNotification>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentDoesNotExist_When_CompleteAppointmentAsync_Then_ThrowsAppointmentNotFoundException()
    {
        // Given
        var appointmentId = Guid.NewGuid();
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointmentId, It.IsAny<CancellationToken>())).ReturnsAsync((Appointment?)null);

        // When
        var act = () => _sut.CompleteAppointmentAsync(appointmentId, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentNotFoundException>(act);
    }

    [Fact]
    public async Task Given_ActingMedicIsNotTheAppointmentsMedic_When_CompleteAppointmentAsync_Then_ThrowsQueueActionNotAllowedException()
    {
        // Given
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.InProgress, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);

        // When - the acting médico (a random id) is not appointment.MedicId.
        var act = () => _sut.CompleteAppointmentAsync(appointment.Id, Guid.NewGuid(), Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<QueueActionNotAllowedException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentIsNotInProgress_When_CompleteAppointmentAsync_Then_ThrowsAppointmentNotInProgressException()
    {
        // Given
        var medicId = Guid.NewGuid();
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);

        // When
        var act = () => _sut.CompleteAppointmentAsync(appointment.Id, medicId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentNotInProgressException>(act);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<Appointment>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentIsInProgress_When_CompleteAppointmentAsync_Then_CompletesItAndAudits()
    {
        // Given
        var medicId = Guid.NewGuid();
        var appointment = new Appointment(
            Guid.NewGuid(), Guid.NewGuid(), medicId, Guid.NewGuid(), FutureMonday, TimeOnly.Parse("09:00"), TimeOnly.Parse("09:30"), AppointmentStatus.InProgress, Guid.NewGuid(), DateTimeOffset.UtcNow);
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(appointment.Id, It.IsAny<CancellationToken>())).ReturnsAsync(appointment);
        _appointmentRepositoryMock.Setup(repository => repository.UpdateAsync(appointment, It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        // When
        var response = await _sut.CompleteAppointmentAsync(appointment.Id, medicId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(AppointmentStatus.Completed, response.Status);
        _appointmentRepositoryMock.Verify(repository => repository.UpdateAsync(appointment, It.IsAny<CancellationToken>()), Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.QueueAppointmentCompleted
                && auditEvent.ActorId == medicId
                && auditEvent.ActorRole == Role.Medic
                && auditEvent.TargetId == appointment.Id
                && auditEvent.TargetType == AuditTargetTypes.Appointment)),
            Times.Once);
    }
}
