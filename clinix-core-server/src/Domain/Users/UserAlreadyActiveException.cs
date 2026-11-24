namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when reactivating an account that's already active.
/// </summary>
public sealed class UserAlreadyActiveException() : Exception("This account is already active.");
