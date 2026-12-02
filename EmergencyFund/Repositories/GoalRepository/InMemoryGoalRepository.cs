using EmergencyFund.Models;
using EmergencyFund.Repositories.GoalRepository;
using System.Collections.Concurrent;

namespace EmergencyFund.Repositories
{
    public class InMemoryGoalRepository : IGoalRepository
    {
        private readonly ConcurrentDictionary<Guid, Goal> _goals = new();
        public Task<Goal?> GetAsync(Guid userId)
        {
            if(_goals.TryGetValue(userId, out var goal))
                return Task.FromResult<Goal?>(goal);

            return Task.FromResult<Goal?>(null);
        }

        public Task<Goal> SetGoalAsync(Guid userId, Goal goal)
        {
            _goals[userId] = goal;
            return Task.FromResult(goal);
        }

        public Task<bool> DeleteGoalAsync(Guid userId)
        {
            return Task.FromResult(_goals.TryRemove(userId, out _));
        }
    }
}
