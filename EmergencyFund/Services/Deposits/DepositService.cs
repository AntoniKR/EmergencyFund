using EmergencyFund.Contracts.Deposits;
using EmergencyFund.Models.Enums;
using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models;
using EmergencyFund.Options;
using EmergencyFund.Repositories.DepositRepositoryFolder;
using Microsoft.Extensions.Options;

namespace EmergencyFund.Services.Deposits
{
    public class DepositService : IDepositService
    {
        private readonly IDepositRepository _repository;
        private readonly DepositCalculationOptions _options;
        public DepositService(IDepositRepository repository,
            IOptionsSnapshot<DepositCalculationOptions> options)
        {
            _repository = repository;
            _options = options.Value;
        }

        public async Task<DepositResponse> CreateAsync(Guid userId, CreateDepositRequest request)
        {
            var deposit = new Deposit
            {
                UserId = userId,
                Name = request.Name,
                Type = request.Type.Value,
                Sum = request.Sum.Value,
                InterestRate = request.InterestRate.Value,
                StartDate = request.StartDate.Value,
                Term = request.Term,
                Capitalization = request.Capitalization.Value            
            };

            // Вычисляем конец даты вклада и ожидаемую сумму
            deposit.EndDate = DepositCalculator.CalculateEndDate(deposit.StartDate, deposit.Term);
            if(deposit.Type == DepositType.Deposit)
            {
                deposit.EstimatedSum = DepositCalculator.CalculateEstimatedSum(deposit.Sum, deposit.InterestRate, deposit.StartDate, deposit.Term, deposit.Capitalization, _options.DaysInYear);
            }
            

            await _repository.AddDepositAsync(deposit);
            return ToResponse(deposit);
        }

        public async Task<bool> DeleteAsync(Guid userId, Guid id)
        {
            return await _repository.DeleteDepositAsync(userId, id);         
        }

        public async Task<IEnumerable<DepositResponse>> GetAllAsync(Guid userId)
        {
            var deposits = await _repository.GetAllDepositsAsync(userId);
            var result = deposits.Select(ToResponse).ToList();
            return result;       
        }

        public async Task<DepositResponse?> GetByIdAsync(Guid userId, Guid id)
        {
            var deposit = await _repository.GetByIdDepositAsync(userId, id);
            if(deposit is null)
            {
                return null;
            }
            return ToResponse(deposit);
        }

        public async Task<DepositResponse?> UpdateAsync(Guid userId, Guid id, UpdateDepositRequest request)
        {
            var deposit = await _repository.GetByIdDepositAsync(userId, id);
            if (deposit is null)
                return null;
            if (deposit.Type != DepositType.SavingsAccount && request.Sum is not null)
                throw new BusinessRuleException(nameof(request.Sum), "Это вклад, а не накопительный счёт. Поменять нельзя");


            deposit.Name = request.Name ?? deposit.Name;
            deposit.Sum  = request.Sum ?? deposit.Sum;

            // Пересчёт estimatedSum — только для вклада (у счёта он «плавающий», считается в ToResponse)
            if (deposit.Type == DepositType.Deposit)
            {
                deposit.EstimatedSum = DepositCalculator.CalculateEstimatedSum(
                    deposit.Sum, deposit.InterestRate, deposit.StartDate, deposit.Term,
                    deposit.Capitalization, _options.DaysInYear);
            }

            await _repository.UpdateDepositAsync(deposit);

            return ToResponse(deposit);
        }
        public Task<DepositCalculationResponse> CalculateAsync(CreateDepositRequest request)
        {
            var endDate = DepositCalculator.CalculateEndDate(request.StartDate.Value, request.Term);
            var estimatedSum = DepositCalculator.CalculateEstimatedSum(
                    request.Sum.Value,
                    request.InterestRate.Value,
                    request.StartDate.Value,
                    request.Term,
                    request.Capitalization.Value,
                    _options.DaysInYear
                );

            return Task.FromResult(new DepositCalculationResponse(endDate, estimatedSum));
        }

        private DepositResponse ToResponse(Deposit deposit)
        {
            decimal? estimatedSum = deposit.EstimatedSum;
            DateOnly? endDate = deposit.EndDate;

            if(deposit.Type == DepositType.SavingsAccount)
            {
                var today = DateOnly.FromDateTime(DateTime.Today);
                endDate = DepositCalculator.CalculateEndDate(today, null);
                estimatedSum = DepositCalculator.CalculateEstimatedSum(
                    deposit.Sum, deposit.InterestRate, deposit.StartDate, null, deposit.Capitalization, _options.DaysInYear);
            }

            return new DepositResponse
                (deposit.Id,
                deposit.Name,
                deposit.Type,
                deposit.Sum,
                deposit.InterestRate,
                deposit.StartDate,
                deposit.Term,
                deposit.Capitalization,
                endDate,
                estimatedSum);

        }



    }
}
