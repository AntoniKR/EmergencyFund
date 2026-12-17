using EmergencyFund.Models.Enums;

namespace EmergencyFund.Models
{
    public class Currency
    {
        public Guid Id { get; set; } = Guid.NewGuid();  // Id
        public Guid UserId { get; set; }                // Привязка валюты к юзеру
        public required string CharCode { get; set; }
        public required string Name { get; set; }
        public decimal Sum { get; set; }
        public decimal Nominal { get; set; }

        public User? User { get; set; }

    }
}
