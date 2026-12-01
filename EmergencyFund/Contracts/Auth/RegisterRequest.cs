using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Contracts.Auth
{
    public record RegisterRequest(
        [Required][EmailAddress(ErrorMessage = "Email не корректный")] string Email,
        [Required(ErrorMessage = "Имя пользователя не может быть пустым!")][StringLength(50, MinimumLength = 1, ErrorMessage = "Необходимо ввести имя пользователя")] string Name,
        [Required][StringLength(128, MinimumLength = 8, ErrorMessage = "Пароль должен быть от 8 до 128 символов")] string Password
    );
}
