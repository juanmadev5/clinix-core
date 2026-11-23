using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// Rate limiting for the authentication-sensitive endpoints that accept unauthenticated credential
/// guesses (login, account creation), plus other mutating endpoints that reuse the same per-IP
/// throttling rather than each defining its own rate limiter from scratch. BCrypt's hashing cost
/// alone is not real throttling against a parallelized brute-force attempt, so this adds actual
/// per-IP request throttling in front of it.
/// </summary>
public static class AuthRateLimitingServiceCollectionExtensions
{
    private const int PermitLimit = 10;
    private const string UnknownClientIpAddress = "unknown";
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.OnRejected = RateLimitRejectionHandler.WriteRejectionAsync;

            // Independent named policies, each with its own PartitionedRateLimiter: a caller's
            // login attempts, account-creation attempts, and specialty-creation attempts draw down
            // separate 10-requests/minute budgets rather than sharing one counter.
            options.AddPolicy(RateLimitPolicyNames.Login, CreatePerIpFixedWindowLimiter);
            options.AddPolicy(RateLimitPolicyNames.UserCreation, CreatePerIpFixedWindowLimiter);
            options.AddPolicy(RateLimitPolicyNames.SpecialtyCreation, CreatePerIpFixedWindowLimiter);
        });

        return services;
    }

    // Partitioned by caller IP only - correct as long as this API is reached directly, with no
    // reverse proxy in front. Once one is added, this needs to read a forwarded-client-IP header
    // (e.g. via ASP.NET Core's forwarded-headers middleware) instead, or every caller behind the
    // proxy will share a single partition.
    private static RateLimitPartition<string> CreatePerIpFixedWindowLimiter(HttpContext httpContext)
    {
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? UnknownClientIpAddress,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = PermitLimit,
                Window = Window
            });
    }
}
