namespace EmergencyFund.Contracts.Auth
{
    public record LoginResponse(
        string Token,
        DateTimeOffset ExpiresAt
    );
}
