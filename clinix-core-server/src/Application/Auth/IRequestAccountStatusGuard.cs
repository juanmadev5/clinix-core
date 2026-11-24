namespace ClinixCore.Application.Auth;

/// <summary>
/// The live, per-request counterpart to the JWT's claims: looks up the acting user fresh from the
/// database on every authenticated request, since neither deactivation nor a pending forced
/// password change can be reflected in a token already issued (a JWT can't be mutated after
/// issuance, and this project has no revocation mechanism). Implemented by
/// <see cref="RequestAccountStatusGuard"/>; invoked by
/// ClinixCore.Api.Authorization.AccountStatusAuthorizationFilter on every action except the ones
/// exempt from it (an AllowAnonymous action is skipped before this is ever called; the dedicated
/// change-password action calls this passing true for <paramref name="isExemptFromPasswordChangeGate"/>).
/// </summary>
public interface IRequestAccountStatusGuard
{
    Task EnsureRequestIsAllowedAsync(Guid userId, bool isExemptFromPasswordChangeGate, CancellationToken cancellationToken);
}
