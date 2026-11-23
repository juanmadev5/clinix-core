using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// Issues an access token for an authenticated <see cref="User"/>. Implemented in Infrastructure
/// (ClinixCore.Infrastructure.Auth.JwtTokenIssuer), kept here in Application as an abstraction so
/// that business logic depends on this interface rather than on the concrete JWT/cryptographic
/// mechanism.
/// </summary>
public interface ITokenIssuer
{
    string Issue(User user);
}
