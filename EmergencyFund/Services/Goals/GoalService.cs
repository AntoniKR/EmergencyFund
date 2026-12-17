using EmergencyFund.Contracts.Goal;
using EmergencyFund.Models;
using EmergencyFund.Repositories.DepositRepositoryFolder;
using EmergencyFund.Repositories.GoalRepositoryFolder;

namespace EmergencyFund.Services.Goals
{
    public class GoalService : IGoalService
    {
        private readonly IDepositRepository _repoDeposits;
        private readonly IGoalRepository _repoGoal;
        public GoalService(IDepositRepository repoDeposits, IGoalRepository repoGoal)
        {
            _repoDeposits = repoDeposits;
            _repoGoal = repoGoal;
        }      

        public async Task<GoalResponse?> GetAsync(Guid userId)
        {
            var goal = await _repoGoal.GetGoalAsync(userId);
            if(goal is null)
            {
                return null;
            }
            decimal currentAmount = await GetCurrentAmountAsync(userId);
            return ToResponse(goal, currentAmount);
        }

        public async Task<GoalResponse> SetAsync(Guid userId, SetGoalRequest request)
        {
            var existing = await _repoGoal.GetGoalAsync(userId);

            Goal goal;
            if(existing is null)
            {
                goal = new Goal
                {
                    UserId = userId,
                    MonthlyExpenses = request.MonthlyExpenses.Value,
                    Months = request.Months.Value,
                    MonthlySavings = request.MonthlySavings.Value
                };
                await _repoGoal.AddGoalAsync(goal);
            }
            else
            {
                existing.MonthlyExpenses = request.MonthlyExpenses.Value;
                existing.Months = request.Months.Value;
                existing.MonthlySavings = request.MonthlySavings.Value;
                await _repoGoal.UpdateGoalAsync(existing);
                goal = existing;
            }

            decimal currentAmount = await GetCurrentAmountAsync(userId);
            return ToResponse(goal, currentAmount);
        }

        public async Task<bool> DeleteAsync(Guid userId)
        {
            return await _repoGoal.DeleteGoalAsync(userId);
        }

        private async Task<decimal> GetCurrentAmountAsync(Guid userId)
        {
            IEnumerable<Deposit> sumDeposits = await _repoDeposits.GetAllDepositsAsync(userId);
            decimal currentAmount = sumDeposits.Sum(s => s.Sum);
            return currentAmount;
        }

        private static GoalResponse ToResponse(Goal goal, decimal currentAmount)
        {
            var targetAmount = GoalCalculator.CalculateTarget(goal.MonthlyExpenses, goal.Months);
            var remainingAmount = GoalCalculator.CalculateRemainingAmount(targetAmount, currentAmount);

            return new GoalResponse(
                goal.MonthlyExpenses,
                goal.Months,
                goal.MonthlySavings,
                targetAmount,
                currentAmount,
                GoalCalculator.CalculateProgressPercent(currentAmount, targetAmount),
                remainingAmount,
                GoalCalculator.CalculateMonthsToGoal(remainingAmount, goal.MonthlySavings)
            );
        }
    }
}
