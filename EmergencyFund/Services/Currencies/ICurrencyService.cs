using EmergencyFund.Contracts.Currencies;

namespace EmergencyFund.Services.Currencies
{
    public interface ICurrencyService
    {
        Task<IEnumerable<CurrencyResponse>> GetAllAsync(Guid userId);
        Task<CurrencyResponse?> GetByIdAsync(Guid userId, Guid id);
        Task<CurrencyResponse> CreateAsync(Guid userId, CreateCurrencyRequest request);
        Task<CurrencyResponse?> UpdateAsync(Guid userId, Guid id, UpdateCurrencyRequest request);
        Task<bool> DeleteAsync(Guid userId, Guid id);

    }
}
