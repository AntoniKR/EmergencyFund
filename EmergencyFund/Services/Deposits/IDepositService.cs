using EmergencyFund.Contracts.Deposits;

namespace EmergencyFund.Services.Deposits
{
    public interface IDepositService
    {
        Task<IEnumerable<DepositResponse>> GetAllAsync(Guid userId, bool? isClosed = null);
        Task<DepositResponse?> GetByIdAsync(Guid userId, Guid id);
        Task<DepositResponse> CreateAsync(Guid userId, CreateDepositRequest request);
        Task<DepositResponse?> UpdateAsync(Guid userId, Guid id, UpdateDepositRequest request);
        Task<DepositCalculationResponse> CalculateAsync(CreateDepositRequest request);
        Task<bool> DeleteAsync(Guid userId, Guid id);
        Task<DepositResponse?> CloseAsync(Guid userId, Guid id, CloseDepositRequest request);

    }
}
