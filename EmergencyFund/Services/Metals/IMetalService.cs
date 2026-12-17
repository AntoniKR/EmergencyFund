using EmergencyFund.Contracts.Metals;

namespace EmergencyFund.Services.Metals
{
    public interface IMetalService
    {
        Task<IEnumerable<MetalResponse>> GetAllAsync(Guid userId);
        Task<MetalResponse?> GetByIdAsync(Guid userId, Guid id);
        Task<MetalResponse> CreateAsync(Guid userId, CreateMetalRequest request);
        Task<MetalResponse?> UpdateAsync(Guid userId, Guid id, UpdateMetalRequest request);
        Task<bool> DeleteAsync(Guid userId, Guid id);

    }
}
