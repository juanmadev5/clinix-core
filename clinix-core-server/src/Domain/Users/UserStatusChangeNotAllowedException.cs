namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when the acting user isn't allowed to deactivate or reactivate a given account: either
/// the target is the acting user's own account (self-deactivation/reactivation is never allowed,
/// so no one can lock themselves out with nobody else able to reverse it), or the acting role
/// doesn't outrank the target's role under <see cref="UserRoleHierarchy"/>. Checked before the
/// target account's current active/inactive state, so a rejection on permission grounds never
/// reveals whether the target was already in the requested state - see UserDeactivationService in
/// Application/Users.
/// </summary>
public sealed class UserStatusChangeNotAllowedException() : Exception("The acting user is not allowed to change this account's status.");
