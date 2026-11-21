using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ClinixCore.Application.Auth;
using ClinixCore.Domain.Users;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace ClinixCore.Infrastructure.Auth;

/// <summary>
/// Self-issues a JWT signed with a locally-held symmetric key - no external identity provider,
/// per docs/conventions/backend/coding-standards.md. The role claim uses <see cref="ClaimTypes.Role"/>
/// directly so it matches what [Authorize(Roles = "...")] checks against regardless of any
/// inbound-claim-mapping configuration.
/// </summary>
public sealed class JwtTokenIssuer(IOptions<JwtOptions> jwtOptions) : ITokenIssuer
{
    public string Issue(User user)
    {
        var options = jwtOptions.Value;

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SigningKey));
        var signingCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256Signature);

        var claimsIdentity = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString())
        });

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = claimsIdentity,
            Issuer = options.Issuer,
            Audience = options.Audience,
            Expires = DateTime.UtcNow.AddMinutes(options.ExpiryMinutes),
            SigningCredentials = signingCredentials
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);
        return tokenHandler.WriteToken(token);
    }
}
