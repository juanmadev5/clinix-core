using System.Security.Claims;
using ClinixCore.Api.Authorization;
using ClinixCore.Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Moq;

namespace ClinixCore.Api.Tests.Authorization;

public sealed class AccountStatusAuthorizationFilterTests
{
    private readonly Mock<IRequestAccountStatusGuard> _accountStatusGuardMock = new();
    private readonly AccountStatusAuthorizationFilter _sut;

    public AccountStatusAuthorizationFilterTests()
    {
        _sut = new AccountStatusAuthorizationFilter(_accountStatusGuardMock.Object);
    }

    private static AuthorizationFilterContext ContextFor(Guid? actingUserId, params object[] endpointMetadata)
    {
        var httpContext = new DefaultHttpContext();
        if (actingUserId is not null)
        {
            var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, actingUserId.Value.ToString()) });
            httpContext.User = new ClaimsPrincipal(identity);
        }

        var actionDescriptor = new ActionDescriptor { EndpointMetadata = endpointMetadata };
        var actionContext = new ActionContext(httpContext, new RouteData(), actionDescriptor);
        return new AuthorizationFilterContext(actionContext, new List<IFilterMetadata>());
    }

    [Fact]
    public async Task Given_AllowAnonymousAction_When_OnAuthorizationAsync_Then_NeverInvokesTheGuard()
    {
        // Given - matches the same metadata ASP.NET Core's own authorization middleware checks
        // for its FallbackPolicy.
        var context = ContextFor(Guid.NewGuid(), new AllowAnonymousAttribute());

        // When
        await _sut.OnAuthorizationAsync(context);

        // Then
        _accountStatusGuardMock.Verify(
            guard => guard.EnsureRequestIsAllowedAsync(It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_NoSubjectClaim_When_OnAuthorizationAsync_Then_NeverInvokesTheGuard()
    {
        // Given - a genuinely anonymous caller hitting an AllowAnonymous action has no subject
        // claim to look up in the first place.
        var context = ContextFor(actingUserId: null);

        // When
        await _sut.OnAuthorizationAsync(context);

        // Then
        _accountStatusGuardMock.Verify(
            guard => guard.EnsureRequestIsAllowedAsync(It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Given_OrdinaryAuthenticatedAction_When_OnAuthorizationAsync_Then_InvokesTheGuardNotExemptFromThePasswordChangeGate()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var context = ContextFor(actingUserId);

        // When
        await _sut.OnAuthorizationAsync(context);

        // Then
        _accountStatusGuardMock.Verify(
            guard => guard.EnsureRequestIsAllowedAsync(actingUserId, false, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ChangePasswordAction_When_OnAuthorizationAsync_Then_InvokesTheGuardExemptFromThePasswordChangeGate()
    {
        // Given - the one action marked exempt from the forced-password-change portion of the gate.
        var actingUserId = Guid.NewGuid();
        var context = ContextFor(actingUserId, new ExemptFromPasswordChangeGateAttribute());

        // When
        await _sut.OnAuthorizationAsync(context);

        // Then
        _accountStatusGuardMock.Verify(
            guard => guard.EnsureRequestIsAllowedAsync(actingUserId, true, It.IsAny<CancellationToken>()),
            Times.Once);
    }
}
