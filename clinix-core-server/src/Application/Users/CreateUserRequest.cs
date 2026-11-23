using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

public sealed record CreateUserRequest(string Email, string Password, Role Role);
