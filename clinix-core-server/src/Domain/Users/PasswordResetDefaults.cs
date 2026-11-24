namespace ClinixCore.Domain.Users;

/// <summary>
/// Fixed values for the password-reset-as-unlock flow: resetting an account's password always
/// sets it to this exact, publicly documented value rather than a randomly generated one -
/// a deliberate, project-owner-confirmed tradeoff for operational simplicity (no secure channel
/// is needed to hand a fresh random password to the affected person) over the extra
/// unpredictability a random value would add. The fixed password only logs the account back in for <see cref="LoginWindow"/>
/// after the reset - once elapsed, it's rejected exactly like any other wrong password, until a
/// real reset or password change happens.
/// </summary>
public static class PasswordResetDefaults
{
    public const string FixedResetPassword = "a.123456";

    public static readonly TimeSpan LoginWindow = TimeSpan.FromMinutes(3);
}
