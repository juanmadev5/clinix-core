namespace ClinixCore.Application.Auth;

/// <summary>
/// Body of a successful login or refresh. <see cref="MustChangePassword"/> lets a client route
/// straight to the forced change-password screen instead of discovering the pending change through
/// a 403 on its next call - it's an informational hint only, never a JWT claim: the per-request
/// account-status gate re-checks the live value from the database on every authenticated call,
/// which stays the actual enforcement.
/// </summary>
public sealed record LoginResponse(string AccessToken, bool MustChangePassword);
