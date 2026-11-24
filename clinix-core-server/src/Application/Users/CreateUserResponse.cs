using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

public sealed record CreateUserResponse(Guid UserId, string FirstName, string LastName, string Email, Role Role);
