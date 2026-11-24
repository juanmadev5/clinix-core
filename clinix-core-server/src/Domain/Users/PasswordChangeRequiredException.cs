namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown by the live, per-request account-status gate (see
/// ClinixCore.Application.Auth.IRequestAccountStatusGuard) when the acting account has a pending
/// forced password change (<see cref="User.MustChangePassword"/>) and the request isn't the one
/// endpoint exempt from this gate (the dedicated change-password action).
/// </summary>
public sealed class PasswordChangeRequiredException() : Exception("This account must change its password before continuing.");
