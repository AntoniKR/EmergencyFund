namespace EmergencyFund.Contracts.Currencies
{
    public record CurrencyResponse(
        Guid Id,
        string CharCode,
        string Name,
        decimal SumInRubles,
        decimal Sum,
        decimal Nominal
    );
}
