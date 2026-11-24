using System.Security.Claims;
using ClinixCore.Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Filters;

namespace ClinixCore.Api.Authorization;

/// <summary>
/// Runs on every MVC action (Controllers only - this project never uses Minimal APIs) and enforces
/// <see cref="IRequestAccountStatusGuard"/> against a fresh database lookup, never the JWT's own
/// claims, since a token can't reflect a deactivation or a forced password reset that happened
/// after it was issued. Registered as a global filter (see Program.cs) so no controller/action
/// needs to opt in. Skipped entirely for an action carrying <see cref="IAllowAnonymous"/> metadata
/// (e.g. login - the same metadata ASP.NET Core's own authorization middleware already checks for
/// its FallbackPolicy) or when the current principal carries no subject claim at all (a genuinely
/// anonymous caller hitting such an action). The health/OpenAPI/Scalar endpoints need no such
/// exemption here at all: they're minimal-routing endpoints, never MVC actions, so this filter
/// never runs for them in the first place.
/// </summary>
public sealed class AccountStatusAuthorizationFilter(IRequestAccountStatusGuard accountStatusGuard) : IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        if (context.ActionDescriptor.EndpointMetadata.OfType<IAllowAnonymous>().Any())
        {
            return;
        }

        var actingUserIdClaim = context.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (actingUserIdClaim is null)
        {
            return;
        }

        var isExemptFromPasswordChangeGate = context.ActionDescriptor.EndpointMetadata
            .OfType<ExemptFromPasswordChangeGateAttribute>()
            .Any();

        await accountStatusGuard.EnsureRequestIsAllowedAsync(
            Guid.Parse(actingUserIdClaim),
            isExemptFromPasswordChangeGate,
            context.HttpContext.RequestAborted);
    }
}
