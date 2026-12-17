using EmergencyFund.Models;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;

namespace EmergencyFund.Repositories.GoalRepositoryFolder
{
    public class GoalRepository : IGoalRepository
    {
        private readonly EmergencyDbContext _db;
        public GoalRepository(EmergencyDbContext db)
        {
            _db = db;
        }

        public async Task<Goal?> GetGoalAsync(Guid userId)
        {
            return await _db.Goals.FirstOrDefaultAsync(g => g.UserId == userId);
        }

        public async Task AddGoalAsync(Goal goal)
        {
            _db.Goals.Add(goal);
            await _db.SaveChangesAsync();
        }
        public async Task UpdateGoalAsync(Goal goal)
        {
            _db.Goals.Update(goal);
            await _db.SaveChangesAsync();
        }
        public async Task<bool> DeleteGoalAsync(Guid userId)
        {
            var goal = await _db.Goals.FirstOrDefaultAsync(g => g.UserId == userId);

            if (goal is null)
            {
                return false;

            }
            _db.Goals.Remove(goal);
            await _db.SaveChangesAsync();
            return true;
        }
    }
}
