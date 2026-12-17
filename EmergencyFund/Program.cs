using EmergencyFund.ExceptionHandler;
using EmergencyFund.Models;
using EmergencyFund.Options;
using EmergencyFund.Repositories;
using EmergencyFund.Repositories.DepositRepositoryFolder;
using EmergencyFund.Repositories.GoalRepositoryFolder;
using EmergencyFund.Repositories.UserRepositoryFolder;
using EmergencyFund.Services.Auth;
using EmergencyFund.Services.Deposits;
using EmergencyFund.Services.Goals;
using EmergencyFund.Services.JwtToken;
using EmergencyFund.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using EmergencyFund.Services.Currencies;
using EmergencyFund.Repositories.CurrencyRepositoryFolder;
using EmergencyFund.Services.Metals;
using EmergencyFund.Repositories.MetalRepositoryFolder;


namespace EmergencyFund
{
    public class Program
    {
        public static void Main(string[] args)
        {
            Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);

            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            builder.Services.AddControllers()
                .AddJsonOptions(options =>
                {
                    // Перевод чисел в строки enums для JSON. Например, monthly пишется числом, а с этой настройкой будет monthly
                    options.JsonSerializerOptions.Converters.Add(
                        new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));

                    // Если неизвестные поля то ошибка 400, т.е. не тихая ошибка
                    options.JsonSerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow;
                });


            builder.Services.AddDbContext<EmergencyDbContext>(options => options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
            // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
            builder.Services.AddOpenApi();
            builder.Services.AddScoped<IDepositService, DepositService>();
            builder.Services.AddScoped<IDepositRepository, DepositRepository>();
            builder.Services.AddScoped<IGoalService, GoalService>();
            builder.Services.AddScoped<IGoalRepository, GoalRepository>();
            builder.Services.AddScoped<IAuthService, AuthService>();
            builder.Services.AddScoped<IUserRepository, UserRepository>();
            builder.Services.AddScoped<ICurrencyService, CurrencyService>();
            builder.Services.AddScoped<ICurrencyRepository, CurrencyRepository>();
            builder.Services.AddHttpClient<CurrencyCalculator>();
            builder.Services.AddScoped<IMetalService, MetalService>();
            builder.Services.AddScoped<IMetalRepository, MetalRepository>();
            builder.Services.AddHttpClient<MetalCalculator>();

            builder.Services.AddMemoryCache();
            builder.Services.AddSingleton<TokenGenerator>();

            builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
            builder.Services.AddProblemDetails();
            builder.Logging.AddSimpleConsole(options => options.IncludeScopes = true);
            builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

            builder.Services.AddOptions<DepositCalculationOptions>()
                .BindConfiguration(DepositCalculationOptions.SectionName)
                .ValidateDataAnnotations()
                .ValidateOnStart();
            builder.Services.AddOptions<JwtOptions>()
                .BindConfiguration(JwtOptions.SectionName)
                .ValidateDataAnnotations()
                .ValidateOnStart();

            builder.Services
                .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                .AddJwtBearer();

            builder.Services
                .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
                .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
                {
                    var jwt = jwtOptions.Value;
                    bearer.MapInboundClaims = false;
                    bearer.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuer = true,
                        ValidIssuer = jwt.Issuer,
                        ValidateAudience = true,
                        ValidAudience = jwt.Audience,
                        ValidateLifetime = true,
                        ClockSkew = TimeSpan.FromSeconds(30),
                        ValidateIssuerSigningKey = true,
                        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key))
                    };
                });



            var app = builder.Build();            
            app.UseExceptionHandler();  // Для обработки всяких ошибок с помощью класса GlobalExceptionHandler

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.MapOpenApi();
            }
            app.UseHttpsRedirection();
            app.UseDefaultFiles();
            app.UseStaticFiles();
            app.UseAuthentication();
            app.UseAuthorization();
            app.MapControllers();

            app.Run();
        }
    }
}
