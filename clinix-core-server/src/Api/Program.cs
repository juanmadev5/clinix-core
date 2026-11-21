using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Asp.Versioning;
using ClinixCore.Api.Correlation;
using ClinixCore.Api.ErrorHandling;
using ClinixCore.Application.Auth;
using ClinixCore.Infrastructure;
using ClinixCore.Infrastructure.Auth;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Serilog;

// A manually-run CLI mode, not part of the running app: prints a BCrypt hash (work factor 12,
// via the same BCryptPasswordHasher login verifies against) for the operator-run SQL INSERT that
// bootstraps the first sys_admin - see clinix-core-server/README.md. Never auto-provisioned.
const string HashPasswordCommand = "hash-password";
if (args.Length == 2 && args[0] == HashPasswordCommand)
{
    var passwordHasher = new BCryptPasswordHasher();
    Console.WriteLine(passwordHasher.Hash(args[1]));
    return;
}

const string ConsoleOutputTemplate =
    "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}";

Log.Logger = new LoggerConfiguration()
    .Enrich.FromLogContext()
    .WriteTo.Console(outputTemplate: ConsoleOutputTemplate)
    .CreateLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Services.AddSerilog();

    builder.Services.AddControllers()
        .AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));
        });

    builder.Services.AddOpenApi();

    builder.Services.AddApiVersioning(options => options.ApiVersionReader = new UrlSegmentApiVersionReader())
        .AddMvc()
        .AddApiExplorer(options => options.SubstituteApiVersionInUrl = true);

    builder.Services.AddProblemDetails();
    builder.Services.AddExceptionHandler<ValidationExceptionHandler>();
    builder.Services.AddExceptionHandler<InvalidCredentialsExceptionHandler>();
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

    builder.Services.AddInfrastructure(builder.Configuration);

    builder.Services.AddValidatorsFromAssemblyContaining<LoginRequestValidator>();
    builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();

    var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
        ?? throw new InvalidOperationException($"Missing '{JwtOptions.SectionName}' configuration section.");

    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtOptions.Issuer,
                ValidateAudience = true,
                ValidAudience = jwtOptions.Audience,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey)),
                ValidateLifetime = true
            };
        });
    builder.Services.AddAuthorization();

    var app = builder.Build();

    app.Services.ApplyPendingMigrations(app.Configuration);

    app.UseCorrelationId();
    app.UseSerilogRequestLogging();
    app.UseExceptionHandler();

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
        app.MapScalarApiReference();
    }

    app.UseHttpsRedirection();

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();
    app.MapHealthChecks("/health");

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}
