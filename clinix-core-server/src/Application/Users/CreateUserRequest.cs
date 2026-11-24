using ClinixCore.Domain;

namespace ClinixCore.Application.Users;

public sealed record CreateUserRequest(string FirstName, string LastName, string Email, string Password, Role Role);
