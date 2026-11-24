using ClinixCore.Domain;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Domain.Tests.PatientAccess;

public sealed class PatientAccessGuardTests
{
    private readonly Mock<IPatientAccessGrantRepository> _patientAccessGrantRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IInstitutionModeProvider> _institutionModeProviderMock = new();
    private readonly PatientAccessGuard _sut;

    public PatientAccessGuardTests()
    {
        _sut = new PatientAccessGuard(
            _patientAccessGrantRepositoryMock.Object,
            _userRepositoryMock.Object,
            _institutionModeProviderMock.Object);
    }

    [Theory]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_ActingRoleThatCanNeverAccessPatientData_When_HasAccessAsync_Then_ReturnsFalseWithoutCheckingModeOrGrants(Role actingUserRole)
    {
        // Given
        var patientId = Guid.NewGuid();

        // When
        var hasAccess = await _sut.HasAccessAsync(Guid.NewGuid(), actingUserRole, patientId, CancellationToken.None);

        // Then
        Assert.False(hasAccess);
        _institutionModeProviderMock.Verify(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()), Times.Never);
        _patientAccessGrantRepositoryMock.Verify(
            repository => repository.FindAsync(It.IsAny<Guid>(), It.IsAny<Guid>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_IndependentModeAndActingRoleIsMedic_When_HasAccessAsync_Then_ReturnsTrue()
    {
        // Given - the lone médico an independent practice can ever have always has access to their
        // own patient base.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);

        // When
        var hasAccess = await _sut.HasAccessAsync(Guid.NewGuid(), Role.Medic, Guid.NewGuid(), CancellationToken.None);

        // Then
        Assert.True(hasAccess);
    }

    [Fact]
    public async Task Given_IndependentModeAndActingRoleIsSpecialCreatedByAMedic_When_HasAccessAsync_Then_ReturnsTrue()
    {
        // Given - special has automatic, immediate access to every patient of the médico who
        // created their own account, resolved via that account's own CreatedBy.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var actingUserId = Guid.NewGuid();
        var creatingMedicId = Guid.NewGuid();
        var specialAccount = new User(actingUserId, "Sam", "Special", "sam@example.com", "hash", Role.Special, creatingMedicId);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>())).ReturnsAsync(specialAccount);

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Special, Guid.NewGuid(), CancellationToken.None);

        // Then
        Assert.True(hasAccess);
    }

    [Fact]
    public async Task Given_IndependentModeAndActingRoleIsSpecialWithNoCreator_When_HasAccessAsync_Then_ReturnsFalse()
    {
        // Given - defensive case: a special account should always have a creator by construction,
        // but the check doesn't blindly assume it.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);
        var actingUserId = Guid.NewGuid();
        var specialAccount = new User(actingUserId, "Sam", "Special", "sam@example.com", "hash", Role.Special, createdBy: null);
        _userRepositoryMock.Setup(repository => repository.FindByIdAsync(actingUserId, It.IsAny<CancellationToken>())).ReturnsAsync(specialAccount);

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Special, Guid.NewGuid(), CancellationToken.None);

        // Then
        Assert.False(hasAccess);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingRoleIsMedicWithAnExplicitGrant_When_HasAccessAsync_Then_ReturnsTrue()
    {
        // Given - clinic mode has no automatic case, not even for a médico - only an explicit grant
        // for this exact (patient, grantee) pair matters.
        var actingUserId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PatientAccessGrant(Guid.NewGuid(), patientId, actingUserId, Guid.NewGuid(), DateTimeOffset.UtcNow));

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Medic, patientId, CancellationToken.None);

        // Then
        Assert.True(hasAccess);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingRoleIsMedicWithoutAGrant_When_HasAccessAsync_Then_ReturnsFalse()
    {
        // Given - not even the médico who registered the patient has automatic access in clinic
        // mode.
        var actingUserId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((PatientAccessGrant?)null);

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Medic, patientId, CancellationToken.None);

        // Then
        Assert.False(hasAccess);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingRoleIsSpecialWithAnExplicitGrant_When_HasAccessAsync_Then_ReturnsTrue()
    {
        // Given - clinic mode treats special exactly like medic: only an explicit grant matters,
        // never who created the account.
        var actingUserId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PatientAccessGrant(Guid.NewGuid(), patientId, actingUserId, Guid.NewGuid(), DateTimeOffset.UtcNow));

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Special, patientId, CancellationToken.None);

        // Then
        Assert.True(hasAccess);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingRoleIsSpecialWithoutAGrant_When_HasAccessAsync_Then_ReturnsFalse()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var patientId = Guid.NewGuid();
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _patientAccessGrantRepositoryMock
            .Setup(repository => repository.FindAsync(patientId, actingUserId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((PatientAccessGrant?)null);

        // When
        var hasAccess = await _sut.HasAccessAsync(actingUserId, Role.Special, patientId, CancellationToken.None);

        // Then
        Assert.False(hasAccess);
    }
}
