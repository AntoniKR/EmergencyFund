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
            var reserveUsed = request.ReserveUsed ?? 0m;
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

            if (request.FromReserve == true)
            {
                // Подсчет свободных резервов
                var allClosedDeposits = await _repository.GetAllDepositsAsync(userId, true);
                var allOpenDeposits = await _repository.GetAllDepositsAsync(userId, false);
                var sumReserve = allClosedDeposits
                    .Sum(d => d.PayoutSum ?? 0);
                var openDepositsFromReserve = allOpenDeposits
                    .Where(d => d.FromReserve == true)
                    .Sum(d => d.ReserveUsed ?? 0);                   
                decimal availableReserve = sumReserve - openDepositsFromReserve;

                if(reserveUsed <= 0)
                    throw new BusinessRuleException(nameof(reserveUsed), "Сумма из резерва должна быть больше 0");
                if (reserveUsed > deposit.Sum)
                    throw new BusinessRuleException(nameof(deposit.ReserveUsed), "Сумма резерва не может быть больше суммы вклада");
                if(reserveUsed > availableReserve)
                    throw new BusinessRuleException(nameof(deposit.ReserveUsed), "Резерв депозита не может быть больше суммы резервов");

                deposit.FromReserve = true;
                deposit.ReserveUsed = reserveUsed;
            }
            else
            {
                deposit.FromReserve = false;
                deposit.ReserveUsed = 0;

            }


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

        public async Task<IEnumerable<DepositResponse>> GetAllAsync(Guid userId, bool? isClosed = null)
        {
            var deposits = await _repository.GetAllDepositsAsync(userId, isClosed);

            var today = DateOnly.FromDateTime(DateTime.Today);
            foreach(var deposit in deposits)
            {
                CloseExpiredDeposit(deposit, today);
            }

            await _repository.SaveRangeAsync(deposits);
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

            var today = DateOnly.FromDateTime(DateTime.Today);
            CloseExpiredDeposit(deposit, today);
            await _repository.UpdateDepositAsync(deposit);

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
            var estimatedSum = request.Type == DepositType.Deposit
                ? DepositCalculator.CalculateEstimatedSum(
                    request.Sum.Value,
                    request.InterestRate.Value,
                    request.StartDate.Value,
                    request.Term,
                    request.Capitalization.Value,
                    _options.DaysInYear
                )
                : null;

            return Task.FromResult(new DepositCalculationResponse(endDate, estimatedSum));
        }

        public async Task<DepositResponse?> CloseAsync(Guid userId, Guid id, CloseDepositRequest request)
        {
            var deposit = await _repository.GetByIdDepositAsync(userId, id);
            if (deposit is null) return null;
            if (deposit.IsClosed) return ToResponse(deposit);   // Вклад уже закрыт

            if (request.PayoutSum is null)
                throw new BusinessRuleException(nameof(request.PayoutSum), "Укажите сумму после закрытия");

            deposit.IsClosed = true;
            deposit.ClosedAt = DateOnly.FromDateTime(DateTime.Today);
            deposit.PayoutSum = request.PayoutSum;
            deposit.ReserveUsed = 0;

            await _repository.UpdateDepositAsync(deposit);
            return ToResponse(deposit);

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

            return new DepositResponse(deposit.Id, deposit.Name, deposit.Type,
                deposit.Sum, deposit.InterestRate, deposit.StartDate,
                deposit.Term, deposit.Capitalization, endDate,
                estimatedSum, deposit.IsClosed, deposit.ClosedAt, deposit.PayoutSum,
                deposit.FromReserve, deposit.ReserveUsed);
        }

        private void CloseExpiredDeposit(Deposit deposit, DateOnly today)
        {
            if (!deposit.IsClosed && deposit.Type == DepositType.Deposit && 
                deposit.EndDate is not null && deposit.EndDate < today)
            {
                deposit.IsClosed = true;
                deposit.ClosedAt = today;
                deposit.PayoutSum = deposit.EstimatedSum ?? deposit.Sum;
                deposit.ReserveUsed = 0;
            }
        }
    }
}
