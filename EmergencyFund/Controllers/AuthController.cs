using EmergencyFund.Contracts.Auth;
using EmergencyFund.Services.Auth;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace EmergencyFund.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        public async Task<ActionResult<UserResponse>> Register(RegisterRequest request)
        {
            var user = await _authService.RegisterAsync(request);
            if (user is null)
                return Problem(statusCode: StatusCodes.Status409Conflict, detail: "Этот email уже зарегистрирован");

            return StatusCode(StatusCodes.Status201Created, user);
        }
        [HttpPost("login")]
        public async Task<ActionResult<LoginResponse>> Login (LoginRequest request)
        {
            var result = await _authService.LoginAsync(request);
            if (result is null)
                return Problem(statusCode: StatusCodes.Status401Unauthorized, detail: "Неверный email или пароль");
            return result;
        }
    }
}
