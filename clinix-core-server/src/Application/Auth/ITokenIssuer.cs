using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Auth;

/// <summary>
/// Issues an access token for an authenticated <see cref="User"/>. Implemented in Infrastructure
/// (ClinixCore.Infrastructure.Auth.JwtTokenIssuer) alongside this project's other wrappers around
/// an external/cryptographic concern - see docs/conventions/backend/architecture-principles.md.
/// </summary>
public interface ITokenIssuer
{
    string Issue(User user);
}
