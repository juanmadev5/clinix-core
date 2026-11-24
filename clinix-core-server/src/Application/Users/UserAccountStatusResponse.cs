using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// An account's identifying info plus its current active/inactive state, returned after a
/// deactivate/reactivate action.
/// </summary>
public sealed record UserAccountStatusResponse(Guid UserId, string FirstName, string LastName, string Email, Role Role, bool IsActive);
