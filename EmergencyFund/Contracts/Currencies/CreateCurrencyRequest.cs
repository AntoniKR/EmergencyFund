using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Contracts.Currencies
{
    public record CreateCurrencyRequest(
        [Required][StringLength(50, MinimumLength = 1, ErrorMessage = "Название валюты не может быть пустым")] string Name,

        // MinimumIsExclusive означает строго больше минимального значения (нуля)
        [Required][Range(0, double.MaxValue, MinimumIsExclusive = true, ErrorMessage = "Сумма должна быть больше 0")] decimal? Sum
        );    
}
