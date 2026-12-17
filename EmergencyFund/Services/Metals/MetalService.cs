using Azure.Core;
using EmergencyFund.Contracts.Metals;
using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models;
using EmergencyFund.Options;
using EmergencyFund.Repositories.MetalRepositoryFolder;
using EmergencyFund.Services.Metals;
using Microsoft.Extensions.Options;

namespace EmergencyFund.Services.Metals
{
    public class MetalService : IMetalService
    {
        private readonly IMetalRepository _repository;
        private readonly MetalCalculator _calculator;
        public MetalService(IMetalRepository repository, MetalCalculator calculator)
        {
            _repository = repository;
            _calculator = calculator;
        }

        public async Task<MetalResponse> CreateAsync(Guid userId, CreateMetalRequest request)
        {
            var price = await _calculator.GetMetalPriceAsync(request.Name);

            var metal = new Metal
            {
                UserId = userId,
                Name = request.Name,
                Amount = request.Amount.Value
            };

            decimal sumInRubles = await GetSumMetal(metal);

            await _repository.AddMetalAsync(metal);
            return ToResponse(metal, sumInRubles);
        }

        public async Task<bool> DeleteAsync(Guid userId, Guid id)
        {
            return await _repository.DeleteMetalAsync(userId, id);         
        }

        public async Task<IEnumerable<MetalResponse>> GetAllAsync(Guid userId)
        {
            var metals = await _repository.GetAllMetalsAsync(userId);
            var rates = await _calculator.GetAllMetalsCachedAsync();

            var result = new List<MetalResponse>(metals.Count());
            foreach (var metal in metals)
            {
                if (!rates.TryGetValue(metal.Name, out var rate))
                {
                    // Металла больше нет в ЦБ — считаем 0.
                    result.Add(ToResponse(metal, 0m));
                    continue;
                }

                decimal sumInRubles = await GetSumMetal(metal);
                result.Add(ToResponse(metal, sumInRubles));
            }
            return result;
        }

        public async Task<MetalResponse?> GetByIdAsync(Guid userId, Guid id)
        {
            var metal = await _repository.GetByIdMetalAsync(userId, id);
            if (metal is null)
                return null;

            decimal sumInRubles = await GetSumMetal(metal);
            return ToResponse(metal, sumInRubles);
        }

        public async Task<MetalResponse?> UpdateAsync(Guid userId, Guid id, UpdateMetalRequest request)
        {
            var metal = await _repository.GetByIdMetalAsync(userId, id);
            if (metal is null)
                return null;

            metal.Amount = request.Amount ?? metal.Amount;
            decimal sumInRubles = await GetSumMetal(metal);

            await _repository.UpdateMetalAsync(metal);
            return ToResponse(metal, sumInRubles);
        }

        private async Task<decimal> GetSumMetal(Metal metal)
        {
            var price = await _calculator.GetMetalPriceAsync(metal.Name);
            decimal sumInRubles = Math.Round(price * metal.Amount, 2, MidpointRounding.AwayFromZero);
            return sumInRubles;
        }
        private static MetalResponse ToResponse(Metal metal, decimal sumInRubles) => new(
            metal.Id,
            metal.Name,
            metal.Amount,
            sumInRubles,
            Math.Round(sumInRubles / metal.Amount, 2, MidpointRounding.AwayFromZero)
        );

    }
}
