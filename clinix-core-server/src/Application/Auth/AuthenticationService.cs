using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Auth;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// Login use case. Always pays the real password-hashing cost on both the "unknown email" and
/// "wrong password" paths - hashing a fixed dummy password when the user isn't found - so both
/// paths take the same amount of time and a caller can't enumerate registered emails by
/// measuring response latency. A deactivated account is rejected with the exact same exception as
/// a wrong password, checked only after the real password hash is already computed against the
/// stored hash (never skipped for a deactivated account), so a deactivated account introduces no
/// third distinguishable response shape or timing profile beyond the two that already exist. When
/// the account has a pending forced password change
/// (<see cref="ClinixCore.Domain.Users.User.MustChangePassword"/>), the fixed temporary password
/// is only accepted within <see cref="PasswordResetDefaults.LoginWindow"/> of the reset; see
/// <see cref="IsWithinAllowedResetWindow"/> for why checking that adds no new timing/shape
/// side-channel on top of the two cases above.
/// </summary>
public sealed class AuthenticationService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    ITokenIssuer tokenIssuer,
    IRefreshTokenStore refreshTokenStore,
    TimeProvider timeProvider,
    IAuditLogger auditLogger) : IAuthenticationService
{
    // Never compared against a real account - exists purely so the "unknown email" path pays the
    // same hashing cost as a real login attempt. Any fixed value works; this one is just descriptive.
    private const string DummyPasswordForTimingEqualization = "clinixcore-timing-equalization-dummy-password";

    public async Task<AuthenticationResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var normalizedEmail = EmailNormalizer.Normalize(request.Email);
        var user = await userRepository.FindByEmailAsync(normalizedEmail, cancellationToken);
        if (user is null)
        {
            passwordHasher.Hash(DummyPasswordForTimingEqualization);

            // The attempted email is never audited, whether or not it resolves to a real account -
            // AuditEvent has no free-text field to carry it in the first place. When it doesn't
            // resolve (here), there's also no real account to identify as the actor, so this event
            // carries no identifying information at all beyond the fact that a login was attempted
            // and failed.
            auditLogger.LogAction(new AuditEvent(AuditActions.LoginFailed, ActorId: null, ActorRole: null, TargetId: null, TargetType: null));
            throw new InvalidCredentialsException();
        }

        // Always computed, even for a deactivated account, so this path's cost/shape matches a
        // wrong-password attempt exactly - skipping the hash for a deactivated account would make
        // it the fastest of the three paths and reveal "this email exists but is deactivated".
        var passwordMatches = passwordHasher.Matches(request.Password, user.PasswordHash);
        var loginAllowed = user.IsActive && passwordMatches && IsWithinAllowedResetWindow(user);
        if (!loginAllowed)
        {
            // Unlike the unknown-email case above, the email resolved to a real account, so that
            // account's own id/role - never the attempted email itself - identifies the actor here.
            auditLogger.LogAction(new AuditEvent(AuditActions.LoginFailed, user.Id, user.Role, TargetId: null, TargetType: null));
            throw new InvalidCredentialsException();
        }

        var accessToken = tokenIssuer.Issue(user);
        var refreshToken = await refreshTokenStore.IssueAsync(user.Id, cancellationToken);
        auditLogger.LogAction(new AuditEvent(AuditActions.LoginSucceeded, user.Id, user.Role, TargetId: null, TargetType: null));
        return new AuthenticationResult(accessToken, refreshToken.Token, refreshToken.ExpiresAt, user.MustChangePassword);
    }

    // Only ever evaluated once the real password hash already matched - a wrong password never
    // reaches this method at all, so it adds no extra work to that (far more common) path. When
    // it does run, it's a single in-memory DateTimeOffset subtraction, negligible next to the
    // BCrypt comparison already paid above - so "temp password correct but window expired" and
    // "wrong password entirely" stay statistically indistinguishable in timing, and both throw
    // the exact same InvalidCredentialsException with the exact same message.
    private bool IsWithinAllowedResetWindow(User user)
    {
        if (!user.MustChangePassword)
        {
            return true;
        }

        return user.PasswordResetAt is not null
            && timeProvider.GetUtcNow() - user.PasswordResetAt.Value <= PasswordResetDefaults.LoginWindow;
    }
}
