namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when a login attempt fails. Used for both an unknown email and a wrong password so a
/// caller can never distinguish the two from the exception alone - see the no-login-timing-
/// side-channel rule in docs/conventions/backend/coding-standards.md, which this exception backs.
/// </summary>
public sealed class InvalidCredentialsException() : Exception("Invalid email or password.");
