namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when a new account's email already belongs to an existing user. Checked only after the
/// acting user's permission to create the requested role has already been confirmed, so this is
/// never reachable by an actor who shouldn't be creating accounts in the first place - see
/// UserCreationService in Application/Users.
/// </summary>
public sealed class EmailAlreadyRegisteredException() : Exception("A user with this email is already registered.");
