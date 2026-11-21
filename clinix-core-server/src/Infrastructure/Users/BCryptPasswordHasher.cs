using ClinixCore.Domain.Users;
using static BCrypt.Net.BCrypt;

namespace ClinixCore.Infrastructure.Users;

/// <summary>
/// BCrypt-based password hasher. Work factor 12 - stronger than BCrypt.Net-Next's own default of
/// 11 - per docs/conventions/backend/coding-standards.md. The CLI bootstrap utility in
/// Api/Program.cs must hash with this exact same class so the first sys_admin's password matches
/// what login will later verify against.
/// </summary>
public sealed class BCryptPasswordHasher : IPasswordHasher
{
    public const int WorkFactor = 12;

    public string Hash(string rawPassword) => HashPassword(rawPassword, WorkFactor);

    public bool Matches(string rawPassword, string passwordHash) => Verify(rawPassword, passwordHash);
}
