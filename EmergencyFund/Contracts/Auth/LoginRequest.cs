using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Contracts.Auth
{
    public record LoginRequest(
        [Required(ErrorMessage = "Необходимо ввести Email")] string Email,
        [Required(ErrorMessage = "Необходимо ввести пароль")] string Password
    );
}
