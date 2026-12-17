namespace EmergencyFund.Contracts.Metals
{
    public record MetalRate(
        string Code,
        string Name,
        decimal Price
    );
}
