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
    // Namespaces every counter key this feature writes to Redis, since the instance is shared with
    // this project's other cache usage (and possibly other apps on this machine) - mirrors
    // InfrastructureServiceCollectionExtensions.RedisInstanceName's own reasoning.
    private const string RedisKeyPrefix = "clinixcore:rate-limit:";
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services)
    {
        services.AddSingleton<IRateLimitCounterStore, RedisRateLimitCounterStore>();

        services.AddRateLimiter(options =>
        {
            options.OnRejected = RateLimitRejectionHandler.WriteRejectionAsync;

            // Independent named policies, each counted under its own Redis key prefix: a caller's
            // login attempts, account-creation attempts, and specialty-creation attempts draw down
            // separate 10-requests/minute budgets rather than sharing one counter - the same
            // per-policy isolation the previous in-memory limiters had, now shared across every
            // instance of this API instead of being kept independently by each one.
            options.AddPolicy(RateLimitPolicyNames.Login, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.Login));
            options.AddPolicy(RateLimitPolicyNames.UserCreation, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.UserCreation));
            options.AddPolicy(RateLimitPolicyNames.SpecialtyCreation, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.SpecialtyCreation));
        });

        return services;
    }

    // Partitioned by caller IP, read from HttpContext.Connection.RemoteIpAddress - correct both
    // when this API is reached directly (that property is already the real caller) and behind the
    // nginx reverse proxy in distributed-harness/docker-compose.yml, since the Forwarded Headers
    // middleware registered in Program.cs overwrites it with the real client IP from
    // X-Forwarded-For before this ever runs.
    private static Func<HttpContext, RateLimitPartition<string>> CreatePerIpRedisFixedWindowLimiter(string policyName)
    {
        return httpContext => RateLimitPartition.Get(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? UnknownClientIpAddress,
            factory: clientIpAddress =>
            {
                var counterStore = httpContext.RequestServices.GetRequiredService<IRateLimitCounterStore>();
                var redisKey = $"{RedisKeyPrefix}{policyName}:{clientIpAddress}";
                return new RedisFixedWindowRateLimiter(redisKey, PermitLimit, Window, counterStore);
            });
    }
}
