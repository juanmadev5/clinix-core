namespace ClinixCore.Application.Users;

/// <summary>
/// Request body for deactivate/reactivate/reset-password. <see cref="CurrentPassword"/> is
/// required, and verified against the acting user's own stored password hash, only when both the
/// acting and target accounts are Admin - see <see cref="UserActionTargetResolver"/>. Unused, and
/// not needed, for every other acting-role/target-role pair, so the body itself stays optional.
/// </summary>
public sealed record UserAccountActionRequest(string? CurrentPassword);
