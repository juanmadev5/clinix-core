using ClinixCore.Application.Appointments;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.Patients;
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
    private readonly Mock<IAppointmentAccessGuard> _appointmentAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly AppointmentService _sut;

    public AppointmentServiceTests()
    {
        _sut = new AppointmentService(
            _appointmentRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _medicScheduleRepositoryMock.Object,
            _medicSpecialtyRepositoryMock.Object,
            _userRepositoryMock.Object,
            _appointmentAccessGuardMock.Object,
            _auditLoggerMock.Object);
    }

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
        var request = new AppointmentListRequest(someoneElsesMedicId, From: null, To: null);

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
        var request = new AppointmentListRequest(MedicId: null, From: null, To: null);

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
        var request = new AppointmentListRequest(requestedMedicId, From: null, To: null);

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
}
