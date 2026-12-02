using EmergencyFund.Models;

namespace EmergencyFund.Repositories.DepositRepository
{
    public interface IDepositRepository
    {
        Task<IReadOnlyList<Deposit>> GetAllAsync(Guid userId); // Получить список депозитов
        Task<Deposit?> GetByIdAsync(Guid userId, Guid id);
        Task<Deposit> AddAsync(Deposit deposit);
        Task<bool> UpdateAsync(Deposit deposit);
        Task<bool> DeleteAsync(Guid userId, Guid id);    // возвращаем true или false при удалении и все
    }
}
 