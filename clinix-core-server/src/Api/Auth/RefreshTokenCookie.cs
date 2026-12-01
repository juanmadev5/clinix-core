namespace ClinixCore.Api.Auth;

/// <summary>
/// Writes/clears the refresh-token cookie with the exact same attributes everywhere it's touched,
/// so login/refresh (append) and logout (clear) can never drift from each other.
/// <c>HttpOnly</c> + <c>Secure</c> + <c>SameSite=Strict</c>: never readable by JavaScript, never
/// sent over plain HTTP, and never attached to a cross-site request at all - including a
/// cross-site top-level navigation, the one case <c>Lax</c> would still allow and
/// <c>Strict</c> doesn't. This cookie has no legitimate reason to survive a cross-site navigation
/// (unlike, say, an OAuth redirect callback), and the frontend/backend are always same-site
/// (same registrable host; only the port differs locally) for every request this cookie is
/// actually needed on, so <c>Strict</c> costs nothing in practice while closing off CSRF via that
/// vector entirely.
/// </summary>
public static class RefreshTokenCookie
{
    internal const string Name = "clinixcore_refresh_token";

    // Scopes the cookie to the one controller that ever reads it, so it isn't attached to every
    // other request this API handles - matches AuthController's own route exactly.
    private const string Path = "/api/v1/auth";

    public static void Append(HttpResponse response, string refreshToken, DateTimeOffset expiresAt)
    {
        response.Cookies.Append(Name, refreshToken, BuildOptions(expiresAt));
    }

    public static void Delete(HttpResponse response)
    {
        response.Cookies.Delete(Name, BuildOptions(DateTimeOffset.UnixEpoch));
    }

    private static CookieOptions BuildOptions(DateTimeOffset expiresAt) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Expires = expiresAt,
        Path = Path
    };
}
