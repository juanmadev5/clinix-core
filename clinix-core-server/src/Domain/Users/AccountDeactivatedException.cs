namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown by the live, per-request account-status gate (see
/// ClinixCore.Application.Auth.IRequestAccountStatusGuard) when an already-issued JWT's subject
/// has since been deactivated. Distinct from <see cref="UserAlreadyDeactivatedException"/>, which
/// is a conflict on the deactivate action itself - this one rejects an unrelated request made
/// with a now-stale token, closing the gap where a token issued before deactivation would
/// otherwise stay valid until it naturally expires.
/// </summary>
public sealed class AccountDeactivatedException() : Exception("This account has been deactivated.");
