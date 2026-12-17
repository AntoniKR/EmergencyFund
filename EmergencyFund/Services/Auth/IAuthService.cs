using EmergencyFund.Contracts.Auth;

namespace EmergencyFund.Services.Auth
{
    public interface IAuthService
    {
        Task<UserResponse?> RegisterAsync(RegisterRequest request);
        Task<LoginResponse?> LoginAsync(LoginRequest request);

    }
}
