using EmergencyFund.Models.Enums;

namespace EmergencyFund.Models
{
    public class Metal
    {
        public Guid Id { get; set; } = Guid.NewGuid();  // Id
        public Guid UserId { get; set; }                // Привязка металла к юзеру
        public required string Name { get; set; }
        public decimal Amount { get; set; }

        public User? User { get; set; }

    }
}
