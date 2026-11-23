namespace ClinixCore.Domain.Users;

/// <summary>
/// A ClinixCore user account. <see cref="CreatedBy"/> is null only for the manually-bootstrapped
/// first sys_admin, which is created directly in the database via a SQL script rather than
/// through the application; every other account traces back to the account that created it,
/// which backs both special's automatic access to its creating médico's patients and the
/// sys_admin observability panel that audits account-creation history.
/// </summary>
public sealed class User
{
    public User(Guid id, string email, string passwordHash, Role role, Guid? createdBy)
    {
        Id = id;
        Email = email;
        PasswordHash = passwordHash;
        Role = role;
        CreatedBy = createdBy;
    }

    public Guid Id { get; }

    public string Email { get; }

    public string PasswordHash { get; }

    public Role Role { get; }

    public Guid? CreatedBy { get; }
}
