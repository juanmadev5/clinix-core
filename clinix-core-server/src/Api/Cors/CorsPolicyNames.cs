namespace ClinixCore.Api.Cors;

/// <summary>
/// Named CORS policies applied via <c>app.UseCors(...)</c>, kept as a constant so the policy name
/// isn't duplicated as a literal between its registration and its usage.
/// </summary>
internal static class CorsPolicyNames
{
    internal const string Frontend = "frontend";
}
