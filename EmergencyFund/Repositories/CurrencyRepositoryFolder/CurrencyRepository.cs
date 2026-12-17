using EmergencyFund.Models;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;

namespace EmergencyFund.Repositories.CurrencyRepositoryFolder
{
    public class CurrencyRepository : ICurrencyRepository
    {
        private readonly EmergencyDbContext _db;
        public CurrencyRepository(EmergencyDbContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Currency>> GetAllCurrencyAsync(Guid userId)
        {
            var currencies = await _db.Currencies
                .Where(d => d.UserId == userId)
                .OrderBy(d => d.Name)
                .ThenBy(d => d.Sum)
                .ToListAsync();               

            return currencies;
        }

        public async Task<Currency?> GetByIdCurrencyAsync(Guid userId, Guid id)
        {
            return await _db.Currencies.FirstOrDefaultAsync(d => d.UserId == userId && d.Id == id);
        }

        public async Task AddCurrencyAsync(Currency currency)
        {
            _db.Currencies.Add(currency);
            await _db.SaveChangesAsync();            
        }

        public async Task UpdateCurrencyAsync(Currency currency)
        {
            if(_db.Entry(currency).State == EntityState.Detached)
                _db.Currencies.Update(currency);
            await _db.SaveChangesAsync();
        }

        public async Task<bool> DeleteCurrencyAsync(Guid userId, Guid id)
        {
            var currencyDeleted = await _db.Currencies
                .FirstOrDefaultAsync(d => d.UserId == userId && d.Id==id);

            if (currencyDeleted is null)
                return false;

            _db.Currencies.Remove(currencyDeleted);
            await _db.SaveChangesAsync();
            return true;
        }
    }
}
