namespace EmergencyFund.Contracts.Deposits
{
    public record DepositCalculationResponse(
        DateOnly? EndDate,
        decimal? EstimatedSum
    );
}
