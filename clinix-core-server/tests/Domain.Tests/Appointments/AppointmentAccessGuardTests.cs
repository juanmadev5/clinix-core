using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Domain.Tests.Appointments;

public sealed class AppointmentAccessGuardTests
{
    private readonly Mock<IInstitutionModeProvider> _institutionModeProviderMock = new();
    private readonly AppointmentAccessGuard _sut;

    public AppointmentAccessGuardTests()
    {
        _sut = new AppointmentAccessGuard(_institutionModeProviderMock.Object);
    }

    [Fact]
    public async Task Given_ClinicModeAndActingUserIsReception_When_EnsureCanManageAsync_Then_IsAllowed()
    {
        // Given
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);

        // When
        var act = () => _sut.EnsureCanManageAsync(Role.Reception, CancellationToken.None);

        // Then
        await act();
    }

    [Theory]
    [InlineData(Role.Medic)]
    [InlineData(Role.Special)]
    [InlineData(Role.Admin)]
    [InlineData(Role.SysAdmin)]
    [InlineData(Role.Display)]
    public async Task Given_ClinicModeAndActingUserIsNotReception_When_EnsureCanManageAsync_Then_ThrowsAppointmentActionNotAllowedException(Role actingUserRole)
    {
        // Given
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(true);

        // When
        var act = () => _sut.EnsureCanManageAsync(actingUserRole, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentActionNotAllowedException>(act);
    }

    [Theory]
    [InlineData(Role.Medic)]
    [InlineData(Role.Special)]
    public async Task Given_IndependentModeAndActingUserIsMedicOrSpecial_When_EnsureCanManageAsync_Then_IsAllowed(Role actingUserRole)
    {
        // Given
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);

        // When
        var act = () => _sut.EnsureCanManageAsync(actingUserRole, CancellationToken.None);

        // Then
        await act();
    }

    [Fact]
    public async Task Given_IndependentModeAndActingUserIsReception_When_EnsureCanManageAsync_Then_ThrowsAppointmentActionNotAllowedException()
    {
        // Given - no reception account can actually exist in independent mode, but the acting role
        // is still checked explicitly rather than assumed impossible.
        _institutionModeProviderMock.Setup(provider => provider.IsClinicModeAsync(It.IsAny<CancellationToken>())).ReturnsAsync(false);

        // When
        var act = () => _sut.EnsureCanManageAsync(Role.Reception, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<AppointmentActionNotAllowedException>(act);
    }
}
