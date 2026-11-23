namespace ClinixCore.Domain.Users;

/// <summary>
/// Normalizes a user's email to this project's canonical, case-insensitive form. Every write
/// (account creation) and read (login lookup) goes through this before touching storage or
/// comparing against a stored value, so two accounts can never differ only by email casing and a
/// login's casing never matters.
/// </summary>
public static class EmailNormalizer
{
    public static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
