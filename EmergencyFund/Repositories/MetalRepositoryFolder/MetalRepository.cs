using EmergencyFund.Models;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;

namespace EmergencyFund.Repositories.MetalRepositoryFolder
{
    public class MetalRepository : IMetalRepository
    {
        private readonly EmergencyDbContext _db;
        public MetalRepository(EmergencyDbContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Metal>> GetAllMetalsAsync(Guid userId)
        {
            var metals = await _db.Metals
                .Where(d => d.UserId == userId)
                .OrderBy(d => d.Name)
                .ThenBy(d => d.Amount)
                .ToListAsync();               

            return metals;
        }

        public async Task<Metal?> GetByIdMetalAsync(Guid userId, Guid id)
        {
            return await _db.Metals.FirstOrDefaultAsync(d => d.UserId == userId && d.Id == id);
        }

        public async Task AddMetalAsync(Metal metal)
        {
            _db.Metals.Add(metal);
            await _db.SaveChangesAsync();            
        }

        public async Task UpdateMetalAsync(Metal metal)
        {
            if(_db.Entry(metal).State == EntityState.Detached)
                _db.Metals.Update(metal);
            await _db.SaveChangesAsync();
        }

        public async Task<bool> DeleteMetalAsync(Guid userId, Guid id)
        {
            var metalDeleted = await _db.Metals
                .FirstOrDefaultAsync(d => d.UserId == userId && d.Id==id);

            if (metalDeleted is null)
                return false;

            _db.Metals.Remove(metalDeleted);
            await _db.SaveChangesAsync();
            return true;
        }
    }
}
