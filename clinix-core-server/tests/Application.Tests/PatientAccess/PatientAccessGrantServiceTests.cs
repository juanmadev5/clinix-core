using ClinixCore.Application.PatientAccess;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.PatientAccess;

public sealed class PatientAccessGrantServiceTests
{
    private readonly Mock<IPatientAccessGrantRepository> _patientAccessGrantRepositoryMock = new();
    private readonly Mock<IPatientRepository> _patientRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IInstitutionModeProvider> _institutionModeProviderMock = new();
    private readonly Mock<IAuditLogger> _auditLoggerMock = new();
    private readonly PatientAccessGrantService _sut;

    public PatientAccessGrantServiceTests()
    {
        _sut = new PatientAccessGrantService(
            _patientAccessGrantRepositoryMock.Object,
            _patientRepositoryMock.Object,
            _userRepositoryMock.Object,
            _institutionModeProviderMock.Object,
            _auditLoggerMock.Object);

        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);
    }

    private static Patient ExistingPatient(Guid id) =>
        new(id, "Ana García", "AB-12345", new DateOnly(1990, 1, 1), phone: null, Guid.NewGuid(), DateTimeOffset.UtcNow);

    private static User EligibleGrantee(Guid id, Role role) =>
        new(id, "Mel", "Medic", "mel@example.com", "hash", role, Guid.NewGuid());

    [Fact]
    public async Task Given_IndependentMode_When_GrantAccessAsync_Then_ThrowsPatientAccessGrantNotAllowedExceptionWithoutCheckingPatientOrGrantee()
    {
        // Given - access is automatic in independent mode; it is never grantable through this
        // mechanism there.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var request = new GrantPatientAccessRequest(Guid.NewGuid());

        // When
        var act = () => _sut.GrantAccessAsync(Guid.NewGuid(), request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessGrantNotAllowedException>(act);
        _patientRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndPatientDoesNotExist_When_GrantAccessAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);
        var request = new GrantPatientAccessRequest(Guid.NewGuid());

        // When
        var act = () => _sut.GrantAccessAsync(Guid.NewGuid(), request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndGranteeDoesNotExist_When_GrantAccessAsync_Then_ThrowsPatientAccessGranteeNotEligibleException()
    {
        // Given
        var patientId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((User?)null);
        var request = new GrantPatientAccessRequest(Guid.NewGuid());

        // When
        var act = () => _sut.GrantAccessAsync(patientId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessGranteeNotEligibleException>(act);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.FindAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_ClinicModeAndGranteeRoleIsNotEligible_When_GrantAccessAsync_Then_ThrowsPatientAccessGranteeNotEligibleException(Role granteeRole)
    {
        // Given
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(granteeId, It.IsAny<CancellationToken>())).ReturnsAsync(EligibleGrantee(granteeId, granteeRole));
        var request = new GrantPatientAccessRequest(granteeId);

        // When
        var act = () => _sut.GrantAccessAsync(patientId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessGranteeNotEligibleException>(act);
    }

    [Theory]
    [InlineData(Role.Medic)]
    [InlineData(Role.Special)]
    public async Task Given_ClinicModeAndEligibleGranteeWithNoExistingGrant_When_GrantAccessAsync_Then_PersistsAndReturnsTheNewGrant(Role granteeRole)
    {
        // Given - the re-read after the insert must genuinely find the row this call's own insert
        // just persisted, so FindAsync is stubbed to reflect what AddAsync actually received rather
        // than a value that's true regardless of whether the insert happened.
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(granteeId, It.IsAny<CancellationToken>())).ReturnsAsync(EligibleGrantee(granteeId, granteeRole));
        PatientAccessGrant? insertedGrant = null;
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<PatientAccessGrant>(), It.IsAny<CancellationToken>()))
            .Callback<PatientAccessGrant, CancellationToken>((grant, _) => insertedGrant = grant)
            .Returns(Task.CompletedTask);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(() => insertedGrant);
        var request = new GrantPatientAccessRequest(granteeId);

        // When
        var response = await _sut.GrantAccessAsync(patientId, request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(patientId, response.PatientId);
        Assert.Equal(granteeId, response.GranteeUserId);
        Assert.Equal(("Mel", "Medic", granteeRole), (response.GranteeFirstName, response.GranteeLastName, response.GranteeRole));
        Assert.Equal(actingUserId, response.GrantedBy);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.AddAsync(It.Is<PatientAccessGrant>(grant => grant.PatientId == patientId && grant.GranteeUserId == granteeId), It.IsAny<CancellationToken>()),
            Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientAccessGranted
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == patientId
                && auditEvent.TargetType == AuditTargetTypes.PatientAccessGrant)),
            Times.Once);
    }

    [Fact]
    public async Task Given_ReReadAfterInsertFindsNoRowDueToAConcurrentRevoke_When_GrantAccessAsync_Then_RetriesTheInsertAndReturnsTheRetriedGrant()
    {
        // Given - the winning row (whether this call's own insert or a concurrent request's) got
        // deleted by a concurrent revoke in the gap between the swallowed unique-violation and the
        // re-read, so the first re-read finds nothing. The slot is free again by then, so retrying
        // the insert should succeed cleanly on the second attempt rather than fabricating a response.
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(granteeId, It.IsAny<CancellationToken>())).ReturnsAsync(EligibleGrantee(granteeId, Role.Medic));
        var addAsyncCallCount = 0;
        PatientAccessGrant? latestInsertedGrant = null;
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.AddAsync(It.IsAny<PatientAccessGrant>(), It.IsAny<CancellationToken>()))
            .Callback<PatientAccessGrant, CancellationToken>((grant, _) =>
            {
                addAsyncCallCount++;
                latestInsertedGrant = grant;
            })
            .Returns(Task.CompletedTask);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(() => addAsyncCallCount >= 2 ? latestInsertedGrant : null);
        var request = new GrantPatientAccessRequest(granteeId);

        // When
        var response = await _sut.GrantAccessAsync(patientId, request, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(patientId, response.PatientId);
        Assert.Equal(granteeId, response.GranteeUserId);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<PatientAccessGrant>(), It.IsAny<CancellationToken>()),
            Times.Exactly(2));
    }

    [Fact]
    public async Task Given_ReReadAfterInsertFindsNoRowOnEveryAttempt_When_GrantAccessAsync_Then_ThrowsPatientAccessGrantConcurrencyExceptionWithoutFabricatingAResponse()
    {
        // Given - genuine, rare contention: the re-read never finds a row, neither on the original
        // attempt nor the retry. This must surface as an error rather than fall back to a grant
        // that was never actually persisted.
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(granteeId, It.IsAny<CancellationToken>())).ReturnsAsync(EligibleGrantee(granteeId, Role.Medic));
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((PatientAccessGrant?)null);
        var request = new GrantPatientAccessRequest(granteeId);

        // When
        var act = () => _sut.GrantAccessAsync(patientId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessGrantConcurrencyException>(act);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<PatientAccessGrant>(), It.IsAny<CancellationToken>()),
            Times.Exactly(2));
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndGrantAlreadyExists_When_GrantAccessAsync_Then_ReturnsTheExistingGrantWithoutPersistingANewOne()
    {
        // Given - idempotent: granting access that's already granted is a no-op that returns the
        // existing grant's own original grantor/timestamp, not a refreshed one.
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        var originalGrantedBy = Guid.NewGuid();
        var originalGrantedAt = DateTimeOffset.UtcNow.AddDays(-5);
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(granteeId, It.IsAny<CancellationToken>())).ReturnsAsync(EligibleGrantee(granteeId, Role.Medic));
        var existingGrant = new PatientAccessGrant(Guid.NewGuid(), patientId, granteeId, originalGrantedBy, originalGrantedAt);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingGrant);
        var request = new GrantPatientAccessRequest(granteeId);

        // When
        var response = await _sut.GrantAccessAsync(patientId, request, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        Assert.Equal(originalGrantedBy, response.GrantedBy);
        Assert.Equal(originalGrantedAt, response.GrantedAt);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.AddAsync(It.IsAny<PatientAccessGrant>(), It.IsAny<CancellationToken>()),
            Times.Never);
        // Nothing actually changed - granting already-granted access is a no-op, so it's never audited.
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_IndependentMode_When_RevokeAccessAsync_Then_ThrowsPatientAccessGrantNotAllowedException()
    {
        // Given
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);

        // When
        var act = () => _sut.RevokeAccessAsync(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientAccessGrantNotAllowedException>(act);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.RemoveAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndPatientDoesNotExist_When_RevokeAccessAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.RevokeAccessAsync(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndGrantActuallyExisted_When_RevokeAccessAsync_Then_RemovesTheGrantAndAudits()
    {
        // Given
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.RemoveAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        await _sut.RevokeAccessAsync(patientId, granteeId, actingUserId, Role.Admin, CancellationToken.None);

        // Then
        _patientAccessGrantRepositoryMock.Verify(repository => repository.RemoveAsync(patientId, granteeId, It.IsAny<CancellationToken>()), Times.Once);
        _auditLoggerMock.Verify(
            logger => logger.LogAction(It.Is<AuditEvent>(auditEvent =>
                auditEvent.Action == AuditActions.PatientAccessRevoked
                && auditEvent.ActorId == actingUserId
                && auditEvent.ActorRole == Role.Admin
                && auditEvent.TargetId == patientId
                && auditEvent.TargetType == AuditTargetTypes.PatientAccessGrant)),
            Times.Once);
    }

    [Fact]
    public async Task Given_ClinicModeAndNoGrantActuallyExisted_When_RevokeAccessAsync_Then_IsANoOpWithoutAuditing()
    {
        // Given - DELETE is idempotent: revoking access that isn't currently granted is a no-op,
        // not an error, so this never checks for an existing grant first - but it must also never
        // be audited as a revocation that didn't actually happen.
        var patientId = Guid.NewGuid();
        var granteeId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.RemoveAsync(patientId, granteeId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        await _sut.RevokeAccessAsync(patientId, granteeId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        _patientAccessGrantRepositoryMock.Verify(repository => repository.RemoveAsync(patientId, granteeId, It.IsAny<CancellationToken>()), Times.Once);
        _auditLoggerMock.Verify(logger => logger.LogAction(It.IsAny<AuditEvent>()), Times.Never);
    }

    [Fact]
    public async Task Given_PatientDoesNotExist_When_ListGrantsAsync_Then_ThrowsPatientNotFoundException()
    {
        // Given
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync((Patient?)null);

        // When
        var act = () => _sut.ListGrantsAsync(Guid.NewGuid(), 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientNotFoundException>(act);
    }

    [Fact]
    public async Task Given_IndependentModeAndPatientExists_When_ListGrantsAsync_Then_StillReturnsGrants()
    {
        // Given - listing has no mode restriction: unlike grant/revoke, a plain read never
        // conflicts with independent mode's automatic-access case.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var patientId = Guid.NewGuid();
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, 1, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _patientAccessGrantRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(0);

        // When
        var response = await _sut.ListGrantsAsync(patientId, 1, 20, CancellationToken.None);

        // Then
        Assert.Empty(response.Items);
    }

    [Fact]
    public async Task Given_PatientWithGrants_When_ListGrantsAsync_Then_ReturnsPagedGrantsWithTotalsAndEachGranteesNameAndRole()
    {
        // Given
        var patientId = Guid.NewGuid();
        var medicGrantee = new User(Guid.NewGuid(), "Mel", "Medic", "mel@example.com", "hash", Role.Medic, Guid.NewGuid());
        var specialGrantee = new User(Guid.NewGuid(), "Sol", "Special", "sol@example.com", "hash", Role.Special, Guid.NewGuid());
        var grants = new List<PatientAccessGrant>
        {
            new(Guid.NewGuid(), patientId, medicGrantee.Id, Guid.NewGuid(), DateTimeOffset.UtcNow),
            new(Guid.NewGuid(), patientId, specialGrantee.Id, Guid.NewGuid(), DateTimeOffset.UtcNow)
        };
        _patientRepositoryMock.Setup(repository => repository.FindByIdAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(ExistingPatient(patientId));
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.ListByPatientAsync(patientId, 2, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(grants);
        _patientAccessGrantRepositoryMock.Setup(repository => repository.CountByPatientAsync(patientId, It.IsAny<CancellationToken>())).ReturnsAsync(12);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([specialGrantee, medicGrantee]);

        // When
        var response = await _sut.ListGrantsAsync(patientId, 2, 10, CancellationToken.None);

        // Then
        Assert.Equal(2, response.Items.Count);
        Assert.Equal(2, response.Page);
        Assert.Equal(10, response.PageSize);
        Assert.Equal(12, response.TotalCount);
        Assert.Equal(("Mel", "Medic", Role.Medic), (response.Items[0].GranteeFirstName, response.Items[0].GranteeLastName, response.Items[0].GranteeRole));
        Assert.Equal(("Sol", "Special", Role.Special), (response.Items[1].GranteeFirstName, response.Items[1].GranteeLastName, response.Items[1].GranteeRole));
        _userRepositoryMock.Verify(
            repository => repository.FindByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()),
            Times.Once);
    }
}
