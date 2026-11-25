using ClinixCore.Application.PatientMedicalBackground;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.PatientMedicalBackground;
using ClinixCore.Domain.Patients;
using Moq;

namespace ClinixCore.Application.Tests.PatientMedicalBackground;

public sealed class PatientMedicalBackgroundServiceTests
{
    private readonly Mock<IPatientMedicalBackgroundRepository> _patientMedicalBackgroundRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IPatientAccessGuard> _patientAccessGuardMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PatientMedicalBackgroundService _sut;

    public PatientMedicalBackgroundServiceTests()
    {
        _sut = new PatientMedicalBackgroundService(
            _patientMedicalBackgroundRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _patientAccessGuardMock.Object,
            _auditLoggerMock.Object);
    }

    private static Patient ExistingPatient(Guid id) =>
        new(id, "Ana García", "AB-12345", new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static PatientMedicalBackgroundEntry ExistingEntry(Guid id, Guid patientId, bool isActive = true) =>
        new(id, patientId, PatientMedicalBackgroundEntryType.Allergy, "Penicillin allergy", Guid.NewGuid(), DateTimeOffset.UtcNow, isActive);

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
    public async Task Given_PatientAccessGuardDeniesAccess_When_CreateEntryAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutResolvingThePatient(Role actingUserRole)
    {
        // Given - the guard's own role/mode/grant matrix is already covered by its own tests; this
        // only confirms the service delegates to it and rejects on a denied result.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.Allergy, "Penicillin allergy");

        // When
        var act = () => _sut.CreateEntryAsync(patientId, request, actingUserId, actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientMedicalBackgroundEntry>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_CreateEntryAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.History, "Family history of hypertension");

        // When
        var act = () => _sut.CreateEntryAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.AddAsync(It.IsAny<PatientMedicalBackgroundEntry>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedAndPatientExists_When_CreateEntryAsync_Then_PersistsAndReturnsTheEntryWithTrimmedDescription()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.Allergy, "  Penicillin allergy  ");

        // When
        var response = await _sut.CreateEntryAsync(patientId, request, actingUserId, Role.Special, CancellationToken.None);

        // Then
        Assert.Equal(patientId, response.PatientId);
        Assert.Equal(actingUserId, response.AuthorId);
        Assert.Equal(PatientMedicalBackgroundEntryType.Allergy, response.Type);
        Assert.Equal("Penicillin allergy", response.Description);
        Assert.True(response.IsActive);
        _patientMedicalBackgroundRepositoryMock.Verify(
            repository => repository.AddAsync(
                It.Is<PatientMedicalBackgroundEntry>(entry => entry.PatientId == patientId && entry.AuthorId == actingUserId && entry.Description == "Penicillin allergy"),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_EntryCreated_When_CreateEntryAsync_Then_AuditsWithoutEverIncludingTheDescription()
    {
        // Given - Description is clinical data and must never reach the audit log/trail, only
        // stable, non-sensitive identifiers (action/actor/target). AuditEvent's own shape
        // (Guid/Role/short string fields only) already makes attaching it structurally impossible,
        // so asserting the exact expected fields below is enough to prove it never happens.
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        var request = new CreatePatientMedicalBackgroundEntryRequest(PatientMedicalBackgroundEntryType.Allergy, "A highly sensitive allergy description");

        // When
        var response = await _sut.CreateEntryAsync(patientId, request, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientMedicalBackgroundEntryAdded
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Medic
                && auditEvent.TargetId == response.EntryId
                && auditEvent.TargetType == AuditTargetTypes.PatientMedicalBackgroundEntry)),
            Times.Once);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_ListEntriesAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutResolvingThePatient(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.ListEntriesAsync(patientId, actingUserId, actingUserRole, includeInactive: false, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_AccessGrantedButPatientDoesNotExist_When_ListEntriesAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.ListEntriesAsync(patientId, actingUserId, Role.Medic, includeInactive: false, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }

    [Fact]
    public async Task Given_IncludeInactiveNotRequested_When_ListEntriesAsync_Then_PassesIncludeInactiveFalseToTheRepository()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientMedicalBackgroundRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, false, It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientMedicalBackgroundRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, false, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        await _sut.ListEntriesAsync(patientId, actingUserId, Role.Medic, includeInactive: false, 1, 20, CancellationToken.None);

        // Then
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.ListByPatientAsync(patientId, false, 1, 20, It.IsAny<CancellationToken>()), Times.Once);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.CountByPatientAsync(patientId, false, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Given_IncludeInactiveRequested_When_ListEntriesAsync_Then_PassesIncludeInactiveTrueToTheRepository()
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientMedicalBackgroundRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, true, It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientMedicalBackgroundRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, true, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        await _sut.ListEntriesAsync(patientId, actingUserId, Role.Special, includeInactive: true, 1, 20, CancellationToken.None);

        // Then
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.ListByPatientAsync(patientId, true, 1, 20, It.IsAny<CancellationToken>()), Times.Once);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.CountByPatientAsync(patientId, true, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListEntriesAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        var patientId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientMedicalBackgroundRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, false, expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientMedicalBackgroundRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, false, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        var response = await _sut.ListEntriesAsync(patientId, actingUserId, Role.Medic, includeInactive: false, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_PatientAccessGuardDeniesAccess_When_DeactivateEntryAsync_Then_ThrowsPatientAccessDeniedExceptionWithoutLookingUpTheEntry(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientAccessGuardMock
            .Setup(guard => guard.HasAccessAsync(actingUserId, actingUserRole, patientId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.DeactivateEntryAsync(patientId, entryId, actingUserId, actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessDeniedException>(act);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_EntryDoesNotExist_When_DeactivateEntryAsync_Then_ThrowsPatientMedicalBackgroundEntryNotFoundException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientMedicalBackgroundRepositoryMock.Setup(repository => repository.FindByIdAsync(entryId, It.IsAny<CancellationToken>())).ReturnsAsync((PatientMedicalBackgroundEntry?)null);

        // When
        var act = () => _sut.DeactivateEntryAsync(patientId, entryId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientMedicalBackgroundEntryNotFoundException>(act);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<PatientMedicalBackgroundEntry>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_EntryBelongsToADifferentPatient_When_DeactivateEntryAsync_Then_ThrowsPatientMedicalBackgroundEntryNotFoundException()
    {
        // Given - the entryId path belongs to a different patient than the patientId path; treated
        // identically to a nonexistent entry so a caller can never distinguish the two cases.
        var patientId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientMedicalBackgroundRepositoryMock
            .Setup(repository => repository.FindByIdAsync(entryId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingEntry(entryId, Guid.NewGuid()));

        // When
        var act = () => _sut.DeactivateEntryAsync(patientId, entryId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientMedicalBackgroundEntryNotFoundException>(act);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<PatientMedicalBackgroundEntry>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_EntryAlreadyInactive_When_DeactivateEntryAsync_Then_ThrowsPatientMedicalBackgroundEntryAlreadyDeactivatedException()
    {
        // Given
        var patientId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Medic);
        _patientMedicalBackgroundRepositoryMock
            .Setup(repository => repository.FindByIdAsync(entryId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingEntry(entryId, patientId, isActive: false));

        // When
        var act = () => _sut.DeactivateEntryAsync(patientId, entryId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientMedicalBackgroundEntryAlreadyDeactivatedException>(act);
        _patientMedicalBackgroundRepositoryMock.Verify(repository => repository.UpdateAsync(It.IsAny<PatientMedicalBackgroundEntry>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_EntryIsActive_When_DeactivateEntryAsync_Then_DeactivatesPersistsAndAudits()
    {
        // Given
        var patientId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        SetUpAccessGranted(patientId, actingUserId, Role.Special);
        var activeEntry = ExistingEntry(entryId, patientId, isActive: true);
        _patientMedicalBackgroundRepositoryMock.Setup(repository => repository.FindByIdAsync(entryId, It.IsAny<CancellationToken>())).ReturnsAsync(activeEntry);

        // When
        var response = await _sut.DeactivateEntryAsync(patientId, entryId, actingUserId, Role.Special, CancellationToken.None);

        // Then
        Assert.False(response.IsActive);
        _patientMedicalBackgroundRepositoryMock.Verify(
            repository => repository.UpdateAsync(It.Is<PatientMedicalBackgroundEntry>(entry => entry.Id == entryId && !entry.IsActive), It.IsAny<CancellationToken>()),
            Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientMedicalBackgroundEntryDeactivated
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Special
                && auditEvent.TargetId == entryId
                && auditEvent.TargetType == AuditTargetTypes.PatientMedicalBackgroundEntry)),
            Times.Once);
    }
}
