using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Domain.Tests.Medics;

public sealed class MedicAccessGuardTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IInstitutionModeProvider> _institutionModeProviderMock = new();
    private readonly MedicAccessGuard _sut;

    public MedicAccessGuardTests()
    {
        _sut = new MedicAccessGuard(_userRepositoryMock.Object, _institutionModeProviderMock.Object);
    }

    private static User ExistingMedic(Guid id) => new(id, "Mary", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);

    [Fact]
    public async Task Given_ActingUserIsAdmin_When_EnsureCanViewAsync_Then_AllowsViewingAnyMedic()
    {
        // Given
        var medicId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingMedic(medicId));

        // When
        var act = () => _sut.EnsureCanViewAsync(medicId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_ActingMedicRequestsOwnId_When_EnsureCanViewAsync_Then_IsAllowed()
    {
        // Given
        var medicId = Guid.NewGuid();
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingMedic(medicId));

        // When
        var act = () => _sut.EnsureCanViewAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_ActingMedicRequestsAnotherMedicsId_When_EnsureCanViewAsync_Then_ThrowsMedicConfigurationNotAllowedException()
    {
        // Given
        var medicId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => _sut.EnsureCanViewAsync(medicId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    [InlineData(Role.Special)]
    [InlineData(Role.SysAdmin)]
    public async Task Given_ActingRoleThatCanNeverView_When_EnsureCanViewAsync_Then_ThrowsMedicConfigurationNotAllowedException(Role actingUserRole)
    {
        // Given
        var medicId = Guid.NewGuid();

        // When
        var act = () => _sut.EnsureCanViewAsync(medicId, Guid.NewGuid(), actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingUserIsAdmin_When_EnsureCanConfigureAsync_Then_AllowsConfiguringAnyMedic()
    {
        // Given
        var medicId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingMedic(medicId));

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_ClinicModeAndActingUserIsMedic_When_EnsureCanConfigureAsync_Then_ThrowsEvenForOwnId()
    {
        // Given - in clinic mode, configuring is the admin's job, not even the médico's own.
        var medicId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
        _userRepositoryMock.Verify(repository => repository.FindByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Given_IndependentModeAndActingMedicRequestsOwnId_When_EnsureCanConfigureAsync_Then_IsAllowed()
    {
        // Given - the lone médico of an independent practice.
        var medicId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ExistingMedic(medicId));

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, medicId, Role.Medic, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_IndependentModeAndActingMedicRequestsAnotherId_When_EnsureCanConfigureAsync_Then_ThrowsMedicConfigurationNotAllowedException()
    {
        // Given - defense in depth: even though at most one médico can exist while no admin does,
        // the target id must still equal the acting médico's own id, not just rely on uniqueness.
        var medicId = Guid.NewGuid();
        var actingUserId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, actingUserId, Role.Medic, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
    }

    [Fact]
    public async Task Given_IndependentModeAndActingUserIsAdmin_When_EnsureCanConfigureAsync_Then_ThrowsMedicConfigurationNotAllowedException()
    {
        // Given - no admin account can actually exist in independent mode, but the acting role is
        // still checked explicitly rather than assumed impossible.
        var medicId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicConfigurationNotAllowedException>(act);
    }

    [Fact]
    public async Task Given_PermittedAdminTargetingNonexistentMedic_When_EnsureCanConfigureAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given
        var medicId = Guid.NewGuid();
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(medicId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((User?)null);

        // When
        var act = () => _sut.EnsureCanConfigureAsync(medicId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
    }

    [Fact]
    public async Task Given_PermittedAdminTargetingAnExistingUserWhoIsNotAMedic_When_EnsureCanConfigureAsync_Then_ThrowsMedicNotFoundException()
    {
        // Given - the id resolves to a real account, but not one with role Medic.
        var targetId = Guid.NewGuid();
        var receptionUser = new User(targetId, "Rita", "Reception", "reception@example.com", "hash", Role.Reception, createdBy: null);
        _institutionModeProviderMock
            .Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _userRepositoryMock
            .Setup(repository => repository.FindByIdAsync(targetId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(receptionUser);

        // When
        var act = () => _sut.EnsureCanConfigureAsync(targetId, Guid.NewGuid(), Role.Admin, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<MedicNotFoundException>(act);
    }
}
