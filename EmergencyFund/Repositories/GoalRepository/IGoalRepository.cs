using EmergencyFund.Models;

namespace EmergencyFund.Repositories.GoalRepository
{
    public interface IGoalRepository
    {
        Task<Goal?> GetAsync(Guid userId);
        Task<Goal> SetGoalAsync(Guid userId, Goal goal);
        Task<bool> DeleteGoalAsync(Guid userId);
    }
}
 