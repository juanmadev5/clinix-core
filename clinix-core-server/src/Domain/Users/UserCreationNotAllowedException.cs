namespace ClinixCore.Domain.Users;

/// <summary>
/// Thrown when the acting user's role isn't allowed to create an account with the requested role
/// under the user-creation hierarchy. Checked before any duplicate-email check, so a rejection
/// never reveals whether the requested email is already registered - see UserCreationService in
/// Application/Users.
/// </summary>
public sealed class UserCreationNotAllowedException() : Exception("The acting user is not allowed to create an account with the requested role.");
