using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// Confirms a password reset happened, without echoing the fixed reset password itself - the
/// caller already knows it, since the reset always applies the same fixed, documented password,
/// and doesn't need it repeated per call.
/// </summary>
public sealed record PasswordResetResponse(Guid UserId, string FirstName, string LastName, string Email, Role Role, DateTimeOffset PasswordResetAt);
