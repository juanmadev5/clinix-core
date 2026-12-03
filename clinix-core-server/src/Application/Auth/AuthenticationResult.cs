namespace ClinixCore.Application.Auth;

/// <summary>
/// The full outcome of a login or a refresh - both mint a fresh access token and rotate the
/// refresh-token session the exact same way, so they share this one result shape. Only
/// <see cref="AccessToken"/> and <see cref="MustChangePassword"/> ever reach the response body
/// (see <see cref="LoginResponse"/>); <see cref="RefreshToken"/>/<see cref="RefreshTokenExpiresAt"/>
/// are for the controller to write into the httpOnly cookie, never serialized themselves.
/// </summary>
public sealed record AuthenticationResult(
    string AccessToken,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt,
    bool MustChangePassword);
