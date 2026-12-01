using EmergencyFund.Models;

namespace EmergencyFund.Repositories.UserRepository
{
    public interface IUserRepository
    {
        Task<User?> GetByEmailAsync(string email);
        Task<bool> AddAsync(User user);
    }
}
 