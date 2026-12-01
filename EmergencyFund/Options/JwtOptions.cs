using System.ComponentModel.DataAnnotations;

namespace EmergencyFund.Options
{
    public class JwtOptions
    {
        public const string SectionName = "Jwt";

        [Required] public string Issuer { get; set; } = string.Empty;
        [Required] public string Audience {  get; set; } = string.Empty;
        [Required, MinLength(32)] public string Key {  get; set; } = string.Empty;
        [Range(1, 1440)] public int LifetimeMinutes { get; set; } = 60;
    }
}
