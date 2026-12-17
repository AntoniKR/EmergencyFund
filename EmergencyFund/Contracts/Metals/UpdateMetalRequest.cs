using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Contracts.Metals
{
    public record UpdateMetalRequest(       
        [Range(0, double.MaxValue, MinimumIsExclusive = true, ErrorMessage = "Сумма должна быть больше 0")] decimal? Amount
    );
}
