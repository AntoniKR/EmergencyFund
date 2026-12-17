using EmergencyFund.Models;

namespace EmergencyFund.Repositories.UserRepositoryFolder
{
    public interface IUserRepository
    {
        Task<User?> GetUserByEmailAsync(string email);
        Task<bool> AddUserAsync(User user);
    }
}
 