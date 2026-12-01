namespace ClinixCore.Application.Auth;

/// <summary>
/// Login use case. Implemented by <see cref="AuthenticationService"/>.
/// </summary>
public interface IAuthenticationService
{
    Task<AuthenticationResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken);
}
