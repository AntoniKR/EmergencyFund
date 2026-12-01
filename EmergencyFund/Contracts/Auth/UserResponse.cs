namespace EmergencyFund.Contracts.Auth
{
    public record UserResponse(
        Guid Id,
        string Email,
        string Name
    );
}
