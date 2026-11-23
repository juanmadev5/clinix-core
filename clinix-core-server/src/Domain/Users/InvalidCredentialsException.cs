namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when a login attempt fails. Used for both an unknown email and a wrong password so a
/// caller can never distinguish the two from the exception alone: both paths must do the same
/// amount of work and return an identical response, so a caller can't tell which one failed.
/// </summary>
public sealed class InvalidCredentialsException() : Exception("Invalid email or password.");
