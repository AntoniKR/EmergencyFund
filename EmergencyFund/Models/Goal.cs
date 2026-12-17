namespace EmergencyFund.Models
{
    public class Goal
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }    // Привязка к юзеру
        public decimal MonthlyExpenses { get; set; }    // Траты в месяц
        public int Months { get; set; } // Кол-во месяцев
        public decimal MonthlySavings { get; set; } // Сколько откладывает в месяц

        public User? User { get; set; }
    }
}
