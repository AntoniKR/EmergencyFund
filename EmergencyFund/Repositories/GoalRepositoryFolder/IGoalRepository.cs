using EmergencyFund.Models;

namespace EmergencyFund.Repositories.GoalRepositoryFolder
{
    public interface IGoalRepository
    {
        Task<Goal?> GetGoalAsync(Guid userId);
        Task AddGoalAsync(Goal goal);
        Task UpdateGoalAsync(Goal goal);
        Task<bool> DeleteGoalAsync(Guid userId);
    }
}
 