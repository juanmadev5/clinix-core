using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

public sealed record CreateUserResponse(Guid UserId, string Email, Role Role);
