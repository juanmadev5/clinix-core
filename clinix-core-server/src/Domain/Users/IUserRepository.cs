namespace ClinixCore.Domain.Users;

/// <summary>
/// Persistence port for <see cref="User"/>. Only exposes what the login use case needs today -
/// methods for the user-creation hierarchy (the root CLAUDE.md's "Backend architecture decisions")
/// belong to that later task, not here.
/// </summary>
public interface IUserRepository
{
    Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken);
}
