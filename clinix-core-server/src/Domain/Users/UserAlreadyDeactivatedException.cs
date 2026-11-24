namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when deactivating an account that's already deactivated.
/// </summary>
public sealed class UserAlreadyDeactivatedException() : Exception("This account is already deactivated.");
