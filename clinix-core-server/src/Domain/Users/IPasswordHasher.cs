namespace ClinixCore.Domain.Users;

/// <summary>
/// Password hashing port. Domain never references the concrete hashing algorithm
/// (BCrypt.Net-Next) directly - see Infrastructure/Users/BCryptPasswordHasher.
/// </summary>
public interface IPasswordHasher
{
    string Hash(string rawPassword);

    bool Matches(string rawPassword, string passwordHash);
}
