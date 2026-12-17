namespace EmergencyFund.Contracts.Metals
{
    public record MetalResponse(
        Guid Id,
        string Name,
        decimal Amount,
        decimal SumInRubles,
        decimal PriceNow
    );
}
