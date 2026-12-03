using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

/// <summary>
/// Wire shape of a single account returned by GET /api/v1/users.
/// </summary>
public sealed record UserListItemResponse(
    Guid UserId,
    string FirstName,
    string LastName,
    string Email,
    Role Role,
    bool IsActive,
    Guid? CreatedBy);
