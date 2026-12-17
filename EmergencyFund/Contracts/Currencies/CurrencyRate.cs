namespace EmergencyFund.Contracts.Currencies
{
    public record CurrencyRate(
        string CharCode,
        string Name,
        decimal Value,
        decimal Nominal
    );
}
