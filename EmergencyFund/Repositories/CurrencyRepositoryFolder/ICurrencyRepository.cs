using EmergencyFund.Models;

namespace EmergencyFund.Repositories.CurrencyRepositoryFolder
{
    public interface ICurrencyRepository
    {
        Task<IEnumerable<Currency>> GetAllCurrencyAsync(Guid userId); // Получить список валют
        Task<Currency?> GetByIdCurrencyAsync(Guid userId, Guid id);
        Task AddCurrencyAsync(Currency currency);
        Task UpdateCurrencyAsync(Currency currency);
        Task<bool> DeleteCurrencyAsync(Guid userId, Guid id);    // возвращаем true или false при удалении и все
    }
}
 