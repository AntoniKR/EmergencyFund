using EmergencyFund.Models;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;

namespace EmergencyFund.Repositories.DepositRepositoryFolder
{
    public class DepositRepository : IDepositRepository
    {
        private readonly EmergencyDbContext _db;
        public DepositRepository(EmergencyDbContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Deposit>> GetAllDepositsAsync(Guid userId, bool? isClosed = null)
        {
            var deposits = await _db.Deposits
                .Where(d => d.UserId == userId && (isClosed == null || d.IsClosed == isClosed)) // Фильтр на закрытые или открытые депозиты
                .OrderBy(d => d.StartDate)
                .ThenBy(d => d.Id)
                .ToListAsync();               

            return deposits;
        }

        public async Task<Deposit?> GetByIdDepositAsync(Guid userId, Guid id)
        {
            return await _db.Deposits.FirstOrDefaultAsync(d => d.UserId == userId && d.Id == id);
        }

        public async Task AddDepositAsync(Deposit deposit)
        {
            _db.Deposits.Add(deposit);
            await _db.SaveChangesAsync();            
        }

        public async Task UpdateDepositAsync(Deposit deposit)
        {
            if(_db.Entry(deposit).State == EntityState.Detached)
                _db.Deposits.Update(deposit);
            await _db.SaveChangesAsync();
        }

        public async Task<bool> DeleteDepositAsync(Guid userId, Guid id)
        {
            var depositDeleted = await _db.Deposits
                .FirstOrDefaultAsync(d => d.UserId == userId && d.Id==id);

            if (depositDeleted is null)
                return false;

            _db.Deposits.Remove(depositDeleted);
            await _db.SaveChangesAsync();
            return true;
        }
        public async Task SaveRangeAsync(IEnumerable<Deposit> deposits)
        {
            await _db.SaveChangesAsync();
        }
    }
}
