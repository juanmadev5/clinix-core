using ClinixCore.Application.ConsultationNotes;
using ClinixCore.Domain;
using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.ConsultationNotes;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;
using Moq;

namespace ClinixCore.Application.Tests.ConsultationNotes;

public sealed class ConsultationNoteServiceTests
{
    private readonly Mock<IConsultationNoteRepository> _consultationNoteRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IAppointmentRepository> _appointmentRepositoryMock = new();
    private readonly Mock<IPatientAccessGuard> _patientAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly ConsultationNoteService _sut;

    public ConsultationNoteServiceTests()
    {
        _sut = new ConsultationNoteService(
            _consultationNoteRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _appointmentRepositoryMock.Object,
            _patientAccessGuardMock.Object,
            _auditLoggerMock.Object);
    }

    private static Patient ExistingPatient(Guid id) =>
        new(id, "Ana García", "AB-12345", new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static Appointment ExistingAppointment(Guid id, Guid patientId) =>
        new(id, patientId, Guid.NewGuid(), Guid.NewGuid(), DateOnly.FromDateTime(DateTime.UtcNow), new TimeOnly(9, 0), new TimeOnly(9, 30), AppointmentStatus.Scheduled, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private void SetUpAccessGranted(Guid patientId, Guid actingUserId, Role actingUserRole) =>
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    [InlineData(Role.Medic)]
    [InlineData(Role.Special)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_CreateNoteAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutResolvingThePatient(Role actingUserRole)
    {
        // Given - the guard's own role/mode/grant matrix is already covered by its own tests; this
        // only confirms the service delegates to it and rejects on a denied result, for every role
        // that could ever reach this far past the controller's own [Authorize] narrowing and beyond.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", AppointmentId: null);

        // When
        var act = () => _sut.CreateNoteAsync(patientId, request, actingUserId, actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _consultationNoteRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<ConsultationNote>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_CreateNoteAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", AppointmentId: null);

        // When
        var act = () => _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _consultationNoteRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<ConsultationNote>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentIdDoesNotResolveToAnExistingAppointment_When_CreateNoteAsync_Then_ThrowsInvalidConsultationNoteAppointmentException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _appointmentRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Appointment?)null);
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", Guid.NewGuid());

        // When
        var act = () => _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidConsultationNoteAppointmentException>(act);
        _consultationNoteRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<ConsultationNote>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentIdBelongsToADifferentPatient_When_CreateNoteAsync_Then_ThrowsInvalidConsultationNoteAppointmentException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var appointmentId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _appointmentRepositoryMock
            .Setup(repository => repository.FindByIdAsync(appointmentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingAppointment(appointmentId, Guid.NewGuid()));
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", appointmentId);

        // When
        var act = () => _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidConsultationNoteAppointmentException>(act);
        _consultationNoteRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<ConsultationNote>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AppointmentIdBelongsToTheSamePatient_When_CreateNoteAsync_Then_PersistsAndReturnsTheNoteWithTheAppointmentId()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        var appointmentId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _appointmentRepositoryMock
            .Setup(repository => repository.FindByIdAsync(appointmentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingAppointment(appointmentId, patientId));
        var request = new CreateConsultationNoteRequest("Patient reports mild headache.", appointmentId);

        // When
        var response = await _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal(appointmentId, response.AppointmentId);
        Assert.Equal(patientId, response.PatientId);
        Assert.Equal(actingUserId, response.AuthorId);
        _consultationNoteRepositoryMock.Verify(
            repository => repository.AddAsync(
                It.Is<ConsultationNote>(note => note.PatientId == patientId && note.AppointmentId == appointmentId && note.AuthorId == actingUserId),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_NoAppointmentIdProvided_When_CreateNoteAsync_Then_PersistsAndReturnsTheNoteWithoutCheckingAnyAppointment()
    {
        // Given - AppointmentId is optional; omitting it must never trigger an appointment lookup.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new CreateConsultationNoteRequest("Prescribed rest and hydration.", AppointmentId: null);

        // When
        var response = await _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Special, CancellationToken.None);

        // Then
        Assert.Null(response.AppointmentId);
        _appointmentRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_ContentWithSurroundingWhitespace_When_CreateNoteAsync_Then_PersistsTrimmedContent()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new CreateConsultationNoteRequest("  Patient reports mild headache.  ", AppointmentId: null);

        // When
        var response = await _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        Assert.Equal("Patient reports mild headache.", response.Content);
    }

    [Fact]
    public async Task Given_NoteCreated_When_CreateNoteAsync_Then_AuditsWithoutEverIncludingContent()
    {
        // Given - Content is free-text clinical data and must never reach the audit log/trail,
        // only stable, non-sensitive identifiers (action/actor/target). AuditEvent's own shape
        // (Guid/Role/short string fields only) already makes attaching Content structurally
        // impossible, so asserting the exact expected fields below is enough to prove it never
        // happens, without a separate "doesn't equal Content" check.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new CreateConsultationNoteRequest("Diagnosed with a highly sensitive condition.", AppointmentId: null);

        // When
        var response = await _sut.CreateNoteAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.ConsultationNoteCreated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Medic
                && auditEvent.TargetId == response.ConsultationNoteId
                && auditEvent.TargetType == AuditTargetTypes.ConsultationNote)),
            Times.Once);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_ListNotesAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutResolvingThePatient(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.ListNotesAsync(patientId, actingUserId, actingUserRole, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_ListNotesAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.ListNotesAsync(patientId, actingUserId, Role.Medic, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }

    [Fact]
    public async Task Given_AccessGrantedAndPatientHasNotes_When_ListNotesAsync_Then_ReturnsPagedNotesWithTotals()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var notes = new List<ConsultationNote>
        {
            new(Guid.NewGuid(), patientId, null, Guid.NewGuid(), "First note.", DateTimeOffset.UtcNow),
            new(Guid.NewGuid(), patientId, null, Guid.NewGuid(), "Second note.", DateTimeOffset.UtcNow)
        };
        _consultationNoteRepositoryMock.Setup(repository => repository.ListByPatientAsync(patientId, 2, 10, It.IsAny<CancellationToken>())).ReturnsAsync(notes);
        _consultationNoteRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(12);

        // When
        var response = await _sut.ListNotesAsync(patientId, actingUserId, Role.Special, 2, 10, CancellationToken.None);

        // Then
        Assert.Equal(2, response.Items.Count);
        Assert.Equal(2, response.Page);
        Assert.Equal(10, response.PageSize);
        Assert.Equal(12, response.TotalCount);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListNotesAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _consultationNoteRepositoryMock.Setup(repository => repository.ListByPatientAsync(patientId, expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>())).ReturnsAsync([]);
        _consultationNoteRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        var response = await _sut.ListNotesAsync(patientId, actingUserId, Role.Medic, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }
}
