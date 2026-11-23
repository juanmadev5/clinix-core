using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// Login use case. Always pays the real password-hashing cost on both the "unknown email" and
/// "wrong password" paths - hashing a fixed dummy password when the user isn't found - so both
/// paths take the same amount of time and a caller can't enumerate registered emails by
/// measuring response latency.
/// </summary>
public sealed class AuthenticationService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    ITokenIssuer tokenIssuer) : IAuthenticationService
{
    // Never compared against a real account - exists purely so the "unknown email" path pays the
    // same hashing cost as a real login attempt. Any fixed value works; this one is just descriptive.
    private const string DummyPasswordForTimingEqualization = "clinixcore-timing-equalization-dummy-password";

    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var normalizedEmail = EmailNormalizer.Normalize(request.Email);
        var user = await userRepository.FindByEmailAsync(normalizedEmail, cancellationToken);
        if (user is null)
        {
            passwordHasher.Hash(DummyPasswordForTimingEqualization);
            throw new InvalidCredentialsException();
        }

        if (!passwordHasher.Matches(request.Password, user.PasswordHash))
        {
            throw new InvalidCredentialsException();
        }

        var accessToken = tokenIssuer.Issue(user);
        return new LoginResponse(accessToken);
    }
}
