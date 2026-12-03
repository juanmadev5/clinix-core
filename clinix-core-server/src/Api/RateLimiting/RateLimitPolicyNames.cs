namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// Named rate limiter policies applied via <c>[EnableRateLimiting(...)]</c>, kept as a constant so
/// the policy name isn't duplicated as a literal across every rate-limited action.
/// </summary>
internal static class RateLimitPolicyNames
{
    internal const string Login = "auth-login";
    internal const string UserCreation = "auth-user-creation";
    internal const string SpecialtyCreation = "specialty-creation";
    internal const string Refresh = "auth-refresh";
    internal const string PatientLookup = "patient-lookup";
}
