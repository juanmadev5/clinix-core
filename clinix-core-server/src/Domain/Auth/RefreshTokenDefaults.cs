namespace ClinixCore.Domain.Auth;

/// <summary>
/// Fixed lifetime of a refresh-token session, from the moment it's first issued at login -
/// carried forward unchanged across every rotation rather than extended on each use, so a session
/// has a hard 7-day ceiling regardless of how often it's silently renewed in the background.
/// </summary>
public static class RefreshTokenDefaults
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);
}
