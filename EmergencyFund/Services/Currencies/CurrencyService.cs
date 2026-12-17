using EmergencyFund.Contracts.Currencies;
using EmergencyFund.Contracts.Deposits;
using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models;
using EmergencyFund.Options;
using EmergencyFund.Repositories.CurrencyRepositoryFolder;
using EmergencyFund.Services.Currencies;
using Microsoft.Extensions.Options;

namespace EmergencyFund.Services.Currencies
{
    public class CurrencyService : ICurrencyService
    {
        private readonly ICurrencyRepository _repository;
        private readonly CurrencyCalculator _calculator;
        public CurrencyService(ICurrencyRepository repository, CurrencyCalculator calculator)
        {
            _repository = repository;
            _calculator = calculator;
        }

        public async Task<CurrencyResponse> CreateAsync(Guid userId, CreateCurrencyRequest request)
        {
            var (sumInRubles, charCode, nominal) = await _calculator.CalculateSumInRublesAsync(request.Name, request.Sum.Value);

            var currency = new Currency
            {
                UserId = userId,
                CharCode = charCode,
                Name =  request.Name,
                Sum = request.Sum.Value,
                Nominal = nominal
            };

            await _repository.AddCurrencyAsync(currency);
            return ToResponse(currency, sumInRubles);
        }

        public async Task<bool> DeleteAsync(Guid userId, Guid id)
        {
            return await _repository.DeleteCurrencyAsync(userId, id);         
        }

        public async Task<IEnumerable<CurrencyResponse>> GetAllAsync(Guid userId)
        {
            var currencies = await _repository.GetAllCurrencyAsync(userId);
            var rates = await _calculator.GetAllRatesCachedAsync();

            var result = new List<CurrencyResponse>(currencies.Count());
            foreach (var c in currencies)
            {
                if (!rates.TryGetValue(c.CharCode, out var rate))
                {
                    // Валюты больше нет в ЦБ — пропускаем или считаем 0. Лучше пропустить с логом,
                    // но для простоты — считаем 0, чтобы список не падал.
                    result.Add(ToResponse(c, 0m));
                    continue;
                }
                var sumInRubles = Math.Round(rate.Value / rate.Nominal * c.Sum, 2, MidpointRounding.AwayFromZero);
                result.Add(ToResponse(c, sumInRubles));
            }
            return result;
        }

        public async Task<CurrencyResponse?> GetByIdAsync(Guid userId, Guid id)
        {
            var currency = await _repository.GetByIdCurrencyAsync(userId, id);
            if (currency is null)
                return null;

            var (sumInRubles, _, _) = await _calculator.CalculateSumInRublesAsync(currency.Name, currency.Sum);
            return ToResponse(currency, sumInRubles);
        }

        public async Task<CurrencyResponse?> UpdateAsync(Guid userId, Guid id, UpdateCurrencyRequest request)
        {
            var currency = await _repository.GetByIdCurrencyAsync(userId, id);
            if (currency is null)
                return null;

            currency.Sum = request.Sum ?? currency.Sum;

            var (sumInRubles, _, _) = await _calculator.CalculateSumInRublesAsync(currency.Name, currency.Sum);

            await _repository.UpdateCurrencyAsync(currency);
            return ToResponse(currency, sumInRubles);
        }

        private static CurrencyResponse ToResponse(Currency currency, decimal sumInRubles) => new(
            currency.Id,
            currency.CharCode,
            currency.Name,
            sumInRubles,
            currency.Sum,
            currency.Nominal
        );

    }
}
