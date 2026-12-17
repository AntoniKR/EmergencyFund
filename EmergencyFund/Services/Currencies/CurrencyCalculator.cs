using EmergencyFund.Contracts.Currencies;
using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models.Enums;
using Microsoft.Extensions.Caching.Memory;
using System.Text.Json;


namespace EmergencyFund.Services.Currencies
{
    public class CurrencyCalculator
    {
        private const string CbrUrl = "https://www.cbr-xml-daily.ru/daily_json.js";
        private const string CacheKey = "cbr_rates";
        private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(23);
        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;

        public CurrencyCalculator(HttpClient httpClient, IMemoryCache cache)
        {
            _httpClient = httpClient;
            _cache = cache;
        }

        // Все курсы из ЦБ, с кешем на час. Ключ — CharCode (USD, EUR…).
        public async Task<Dictionary<string, CurrencyRate>> GetAllRatesCachedAsync()
        {
            if (_cache.TryGetValue(CacheKey, out Dictionary<string, CurrencyRate>? cached) && cached is not null)
                return cached;

            var json = await _httpClient.GetStringAsync(CbrUrl);
            var rates = ParseRates(json);
            _cache.Set(CacheKey, rates, CacheDuration);
            return rates;
        }
        // Одна валюта по названию («Доллар США»): сумма в рублях, код, номинал.
        public async Task<(decimal sumInRuble, string charCode, decimal nominal)> CalculateSumInRublesAsync(string name, decimal sum)
        {
            var rates = await GetAllRatesCachedAsync();

            var rate = rates.Values.FirstOrDefault(r =>
                string.Equals(r.Name, name, StringComparison.OrdinalIgnoreCase));

            if (rate is null)
                throw new BusinessRuleException(nameof(name), $"Валюта «{name}» не найдена в курсах ЦБ");

            var priceForOne = rate.Value / rate.Nominal;
            var sumInRuble = Math.Round(priceForOne * sum, 2, MidpointRounding.AwayFromZero);
            return (sumInRuble, rate.CharCode, rate.Nominal);
        }
        // Чистая функция: цена за одну единицу валюты по номиналу и стоимости номинала.
        public static decimal CalculatePriceForOneCurrency(decimal nominal, decimal value)
        {
            return Math.Round(value / nominal, 2, MidpointRounding.AwayFromZero);
        }

        private static Dictionary<string, CurrencyRate> ParseRates(string json)
        {
            using var doc = JsonDocument.Parse(json);

            if (!doc.RootElement.TryGetProperty("Valute", out var valute))
                throw new InvalidOperationException("В ответе ЦБ нет раздела Valute");

            var rates = new Dictionary<string, CurrencyRate>(StringComparer.OrdinalIgnoreCase);

            foreach (var prop in valute.EnumerateObject())
            {
                var v = prop.Value;
                var charCode = v.GetProperty("CharCode").GetString()
                    ?? throw new InvalidOperationException("CharCode отсутствует в ответе ЦБ");
                var name = v.GetProperty("Name").GetString()
                    ?? throw new InvalidOperationException("Name отсутствует в ответе ЦБ");
                var value = v.GetProperty("Value").GetDecimal();
                var nominal = v.GetProperty("Nominal").GetDecimal();

                rates[charCode] = new CurrencyRate(charCode, name, value, nominal);
            }

            return rates;
        }      
    }
}
