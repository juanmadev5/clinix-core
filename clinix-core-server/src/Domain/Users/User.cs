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
    public User(
        Guid id,
        string firstName,
        string lastName,
        string email,
        string passwordHash,
        Role role,
        Guid? createdBy,
        bool isActive = true,
        bool mustChangePassword = false,
        DateTimeOffset? passwordResetAt = null,
        int? consultingRoomNumber = null)
    {
        Id = id;
        FirstName = firstName;
        LastName = lastName;
        Email = email;
        PasswordHash = passwordHash;
        Role = role;
        CreatedBy = createdBy;
        IsActive = isActive;
        MustChangePassword = mustChangePassword;
        PasswordResetAt = passwordResetAt;
        ConsultingRoomNumber = consultingRoomNumber;
    }

    public Guid Id { get; }

    public string FirstName { get; }

    public string LastName { get; }

    public string Email { get; }

    public string PasswordHash { get; private set; }

    public Role Role { get; }

    public Guid? CreatedBy { get; }

    public bool IsActive { get; private set; }

    /// <summary>
    /// Whether this account must change its password before it can do anything else. Set by a
    /// password reset (<see cref="MarkPasswordReset"/>), cleared by a real password change
    /// (<see cref="CompletePasswordChange"/>). Never carried in the JWT - a token issued before
    /// either of those happens can't reflect the change after the fact, so every authenticated
    /// request re-checks this fresh from the database; see
    /// ClinixCore.Application.Auth.IRequestAccountStatusGuard.
    /// </summary>
    public bool MustChangePassword { get; private set; }

    /// <summary>
    /// When the password was last reset to the fixed value (see
    /// ClinixCore.Domain.Users.PasswordResetDefaults), or null if it never has been, or if it was
    /// since superseded by a real password change. Backs the short login window a reset account's
    /// fixed password is usable for - see AuthenticationService.
    /// </summary>
    public DateTimeOffset? PasswordResetAt { get; private set; }

    /// <summary>
    /// The médico's own room number, assigned by admin (or self-assigned in independent mode)
    /// independently of the display-managed pasillo/consulting-room catalog - a plain integer tag,
    /// not a reference into that catalog. Null until assigned, and clearable back to null. A
    /// médico is only eligible for a display pasillo assignment once this is non-null - see
    /// ClinixCore.Domain.MedicCorridorAssignments.IMedicCorridorAssignmentRepository.
    /// </summary>
    public int? ConsultingRoomNumber { get; private set; }

    /// <summary>
    /// Deactivates this account - e.g. when the person leaves the institution. Never deletes the
    /// row: the account's history (who it created, who created it) must survive for audit
    /// purposes. The caller (UserDeactivationService) enforces the "already deactivated" and
    /// permission rules before this is ever invoked, not this method itself.
    /// </summary>
    public void Deactivate() => IsActive = false;

    /// <summary>
    /// Reverses <see cref="Deactivate"/>, e.g. to undo a mistaken deactivation. The caller
    /// (UserDeactivationService) enforces the "already active" and permission rules before this is
    /// ever invoked, not this method itself.
    /// </summary>
    public void Reactivate() => IsActive = true;

    /// <summary>
    /// Resets this account's password to the fixed, documented value (see
    /// <see cref="PasswordResetDefaults.FixedResetPassword"/>) and flags it as requiring a real
    /// change before it can do anything else. Doubles as "unlock": calling this again on an
    /// account that's already pending a change simply refreshes <see cref="PasswordResetAt"/> and
    /// leaves the flag set - there's no separate unlock operation. The caller
    /// (PasswordResetService) enforces the permission rules before this is ever invoked, not this
    /// method itself.
    /// </summary>
    public void MarkPasswordReset(string passwordHash, DateTimeOffset resetAt)
    {
        PasswordHash = passwordHash;
        MustChangePassword = true;
        PasswordResetAt = resetAt;
    }

    /// <summary>
    /// Completes a real password change - self-service or following a reset - clearing any
    /// pending-change state so the account returns to its normal, unrestricted state. The caller
    /// (ChangePasswordService) validates the current password before this is ever invoked, not
    /// this method itself.
    /// </summary>
    public void CompletePasswordChange(string passwordHash)
    {
        PasswordHash = passwordHash;
        MustChangePassword = false;
        PasswordResetAt = null;
    }

    /// <summary>
    /// Sets or clears this médico's own room number. The caller
    /// (MedicConsultingRoomNumberService) enforces the permission rules before this is ever
    /// invoked, not this method itself.
    /// </summary>
    public void AssignConsultingRoomNumber(int? consultingRoomNumber) => ConsultingRoomNumber = consultingRoomNumber;
}
