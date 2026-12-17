using EmergencyFund.Contracts.Auth;
using EmergencyFund.Models;
using EmergencyFund.Repositories.UserRepositoryFolder;
using EmergencyFund.Services.JwtToken;
using Microsoft.AspNetCore.Identity;

namespace EmergencyFund.Services.Auth
{
    public class AuthService : IAuthService
    {
        private readonly IUserRepository _userRepository;
        private readonly IPasswordHasher<User> _hasher;
        private readonly TokenGenerator _tokenGenerator;

        public AuthService(IUserRepository userRepository, IPasswordHasher<User> hasher, TokenGenerator tokenGenerator)
        {
            _userRepository = userRepository;
            _hasher = hasher;
            _tokenGenerator = tokenGenerator;
        }
        public async Task<UserResponse?> RegisterAsync(RegisterRequest request)
        {
            var user = new User
            {
                Email = request.Email.Trim().ToLowerInvariant(),
                PasswordHash = string.Empty,
                Name = request.Name
            };

            user.PasswordHash = _hasher.HashPassword(user, request.Password);

            if (await _userRepository.AddUserAsync(user))
                return ToResponse(user);
            else
                return null;
        }

        public async Task<LoginResponse?> LoginAsync(LoginRequest request)
        {
            var user = await _userRepository.GetUserByEmailAsync(request.Email.Trim().ToLowerInvariant());
            if (user is null)
                return null;

            var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
            if(result != PasswordVerificationResult.Failed)
            {
                var token = _tokenGenerator.Generate(user);
                return new LoginResponse(token.Token, token.ExpiresAt);
            }
            else
            {  return null; }

        }
        private static UserResponse ToResponse(User user) => new
            (user.Id,
             user.Email,
             user.Name);

    }
}
