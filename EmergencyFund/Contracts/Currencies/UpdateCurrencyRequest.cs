using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Contracts.Currencies
{
    public record UpdateCurrencyRequest(       
        [Range(0, double.MaxValue, MinimumIsExclusive = true, ErrorMessage = "Сумма должна быть больше 0")] decimal? Sum
    );

}
