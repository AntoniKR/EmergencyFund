using EmergencyFund.Contracts.Auth;
using EmergencyFund.Models;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;

namespace EmergencyFund.Repositories.UserRepositoryFolder
{
    public class UserRepository : IUserRepository
    {
        private readonly EmergencyDbContext _db;
        public UserRepository(EmergencyDbContext db)
        {
            _db = db;
        }

        public async Task<bool> AddUserAsync(User user)
        {
            if (await _db.Users.AnyAsync(u => u.Email == user.Email))
                return false;

            _db.Users.Add(user);
            await _db.SaveChangesAsync();
            return true;            
        }

        public async Task<User?> GetUserByEmailAsync(string email)
        {
            return await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        }
    }
}
