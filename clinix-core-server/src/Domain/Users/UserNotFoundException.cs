namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when a user id referenced by another feature (e.g. account deactivation/reactivation)
/// doesn't resolve to an existing account.
/// </summary>
public sealed class UserNotFoundException() : Exception("The requested user account does not exist.");
