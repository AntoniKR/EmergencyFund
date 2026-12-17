using EmergencyFund.Models;

namespace EmergencyFund.Repositories.MetalRepositoryFolder
{
    public interface IMetalRepository
    {
        Task<IEnumerable<Metal>> GetAllMetalsAsync(Guid userId); // Получить список металлов
        Task<Metal?> GetByIdMetalAsync(Guid userId, Guid id);
        Task AddMetalAsync(Metal metal);
        Task UpdateMetalAsync(Metal metal);
        Task<bool> DeleteMetalAsync(Guid userId, Guid id);    // возвращаем true или false при удалении и все
    }
}
 