using EmergencyFund.Models;
using System.Collections.Concurrent;

namespace EmergencyFund.Repositories.UserRepository
{
    public class InMemoryUserRepository : IUserRepository
    {
        private readonly ConcurrentDictionary<string, User> _users = new(StringComparer.OrdinalIgnoreCase);

        public Task<bool> AddAsync(User user)
        {
            return Task.FromResult(_users.TryAdd(user.Email, user));
        }

        public Task<User?> GetByEmailAsync(string email)
        {
            if (_users.TryGetValue(email, out var user))
                return Task.FromResult<User?>(user);
            return Task.FromResult<User?>(null);
        }
    }
}
