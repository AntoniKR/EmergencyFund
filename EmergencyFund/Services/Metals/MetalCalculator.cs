using EmergencyFund.Contracts.Metals;
using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models.Enums;
using Microsoft.Extensions.Caching.Memory;
using System.Text;
using System.Text.Json;
using System.Xml.Linq;
using System.Globalization;


namespace EmergencyFund.Services.Metals
{
    public class MetalCalculator
    {
        private const string CacheKey = "cbr_metals";
        private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(4);
        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;

        public MetalCalculator(HttpClient httpClient, IMemoryCache cache)
        {
            _httpClient = httpClient;
            _cache = cache;
        }

        // Все курсы из ЦБ, с кешем на час. Ключ — название металла
        public async Task<Dictionary<string, decimal>> GetAllMetalsCachedAsync()
        {
            if (_cache.TryGetValue(CacheKey, out Dictionary<string, decimal>? cached) && cached is not null)
                return cached;

            var rates = await FetchMetalsAsync();
            _cache.Set(CacheKey, rates, CacheDuration);
            return rates;
        }

        public async Task<decimal> GetMetalPriceAsync(string nameMetal)
        {
            var metals = await GetAllMetalsCachedAsync();
            if (!metals.TryGetValue(nameMetal, out var price))
                throw new BusinessRuleException(nameof(nameMetal), $"Металл {nameMetal} не найден");

            return price;
        }

        public async Task<Dictionary<string, decimal>> FetchMetalsAsync()
        {
            var codes = new Dictionary<string, string>
            {
                ["Золото"] = "1",
                ["Серебро"] = "2",
                ["Платина"] = "3",
                ["Палладий"] = "4"
            };

            var date = DateTime.Today;
            for (int attempt = 0; attempt < 7; attempt++)
            {
                string day = date.ToString("dd");
                string month = date.ToString("MM");
                string year = date.ToString("yyyy");
                string url = $"https://www.cbr.ru/scripts/xml_metall.asp?date_req1={day}/{month}/{year}&date_req2={day}/{month}/{year}";

                var response = await _httpClient.GetAsync(url);
                response.EnsureSuccessStatusCode();

                var bytes = await response.Content.ReadAsByteArrayAsync();
                var dataAsset = Encoding.GetEncoding("windows-1251").GetString(bytes);
                var doc = XDocument.Parse(dataAsset);

                var records = doc.Descendants("Record").ToList();
                if(records.Count > 0)
                {
                    var result = new Dictionary<string, decimal>();
                    foreach(var (name, code) in codes)
                    {
                        var record = records.FirstOrDefault(r => r.Attribute("Code")?.Value == code);

                        if (record is null)
                            continue;

                        var sellPrice = record.Element("Sell")?.Value?.Replace(',', '.');
                        if (sellPrice is not null && decimal.TryParse(sellPrice, NumberStyles.Any, CultureInfo.InvariantCulture, out var price))
                        {
                            result[name] = price;
                        }
                    }

                    if (result.Count > 0)
                        return result;
                }

                date = date.AddDays(-1);
            }

            throw new InvalidOperationException("Не удалось получить курсы металлов из ЦБ за последние 7 дней");
        }
    }
}
