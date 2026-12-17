using EmergencyFund.Models;

namespace EmergencyFund.Repositories.DepositRepositoryFolder
{
    public interface IDepositRepository
    {
        Task<IEnumerable<Deposit>> GetAllDepositsAsync(Guid userId); // Получить список депозитов
        Task<Deposit?> GetByIdDepositAsync(Guid userId, Guid id);
        Task AddDepositAsync(Deposit deposit);
        Task UpdateDepositAsync(Deposit deposit);
        Task<bool> DeleteDepositAsync(Guid userId, Guid id);    // возвращаем true или false при удалении и все
    }
}
 