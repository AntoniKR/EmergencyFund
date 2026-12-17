using EmergencyFund.Contracts.Goal;

namespace EmergencyFund.Services.Goals
{
    public interface IGoalService
    {
        Task<GoalResponse?> GetAsync(Guid userId);
        Task<GoalResponse> SetAsync(Guid userId, SetGoalRequest request);
        Task<bool> DeleteAsync(Guid userId);
    }
}
