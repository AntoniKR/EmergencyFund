using EmergencyFund.Models;
using System.Collections.Concurrent;

namespace EmergencyFund.Repositories.DepositRepository
{
    public class InMemoryDepositRepository : IDepositRepository
    {
        private readonly ConcurrentDictionary<Guid, Deposit> _deposits = new();

        public Task<IReadOnlyList<Deposit>> GetAllAsync(Guid userId)
        {
            IReadOnlyList<Deposit> deposits = _deposits.Values
                .Where(d => d.UserId == userId)
                .OrderBy(d => d.StartDate)
                .ThenBy(d => d.Id)
                .ToList();

            return Task.FromResult(deposits);
        }

        public Task<Deposit?> GetByIdAsync(Guid userId, Guid id)
        {          
            if (_deposits.TryGetValue(id, out var deposit) && deposit.UserId == userId)
            {
                return Task.FromResult<Deposit?>(deposit);
            }
            return Task.FromResult<Deposit?>(null);
        }

        public Task<Deposit> AddAsync(Deposit deposit)
        {
            if(_deposits.TryAdd(deposit.Id, deposit))
                return Task.FromResult(deposit);
            throw new ArgumentException("Такой вклад уже существует");
        }

        public Task<bool> DeleteAsync(Guid userId, Guid id)
        {
            if (!_deposits.TryGetValue(id, out var deposit) || deposit.UserId != userId)
                return Task.FromResult(false);
            return Task.FromResult(_deposits.TryRemove(id, out _));
        }

        public Task<bool> UpdateAsync(Deposit deposit)
        {
            if (_deposits.TryGetValue(deposit.Id, out var current))
            {
                return Task.FromResult(_deposits.TryUpdate(deposit.Id, deposit, current));
            }

            return Task.FromResult(false);
        }
    }
}
