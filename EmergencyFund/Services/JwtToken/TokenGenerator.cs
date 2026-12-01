using EmergencyFund.Options;
using Microsoft.Extensions.Options;
using EmergencyFund.Models;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;


namespace EmergencyFund.Services.JwtToken
{
    public sealed class TokenGenerator(IOptionsMonitor<JwtOptions> options)
    {
        public (string Token, DateTimeOffset ExpiresAt) Generate(User user)
        {
            var jwt = options.CurrentValue;
            var expiresAt = DateTimeOffset.UtcNow.AddMinutes(jwt.LifetimeMinutes);

            var descriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                    new Claim(JwtRegisteredClaimNames.Email, user.Email)
                }),
                Issuer = jwt.Issuer,
                Audience = jwt.Audience,
                Expires = expiresAt.UtcDateTime,
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    SecurityAlgorithms.HmacSha256)
            };

            var token = new JsonWebTokenHandler().CreateToken(descriptor);
            return (token, expiresAt);
        }
    }
}
