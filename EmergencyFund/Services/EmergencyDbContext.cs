using Microsoft.EntityFrameworkCore;
using EmergencyFund.Models;

namespace EmergencyFund.Services
{
    public class EmergencyDbContext : DbContext
    {
        public EmergencyDbContext(DbContextOptions<EmergencyDbContext> options) : base(options) { }

        public DbSet<Deposit> Deposits { get; set; }
        public DbSet<Goal> Goals { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Currency> Currencies { get; set; }
        public DbSet<Metal> Metals { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            foreach(var diffKey in modelBuilder.Model   // Удаление активов при удалении юзера
                .GetEntityTypes()
                .SelectMany(e => e.GetForeignKeys())
                .Where(fk => fk.PrincipalEntityType.ClrType == typeof(User)))
            {
                diffKey.DeleteBehavior = DeleteBehavior.Cascade;
            }

            modelBuilder.Entity<Goal>()
                .HasIndex(g => g.UserId)
                .IsUnique();
        }
    }
}
