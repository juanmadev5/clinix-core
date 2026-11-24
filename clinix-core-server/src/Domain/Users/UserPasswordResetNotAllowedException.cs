namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when the acting user isn't allowed to reset a given account's password: either the
/// target is the acting user's own account (self-reset is never allowed, mirroring
/// self-deactivation/reactivation so nobody can lock out or unlock only themselves), or the
/// acting role doesn't outrank the target's role under <see cref="UserRoleHierarchy"/>.
/// </summary>
public sealed class UserPasswordResetNotAllowedException() : Exception("The acting user is not allowed to reset this account's password.");
