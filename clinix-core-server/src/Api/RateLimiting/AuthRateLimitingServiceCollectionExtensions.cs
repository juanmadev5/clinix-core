using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// Rate limiting for the authentication-sensitive endpoints that accept unauthenticated credential
/// guesses (login, account creation), plus other mutating or enumeration-shaped endpoints (admin's
/// exact patient lookup by document id) that reuse the same per-IP throttling rather than each
/// defining its own rate limiter from scratch. BCrypt's hashing cost alone is not real throttling
/// against a parallelized brute-force attempt, so this adds actual per-IP request throttling in
/// front of it.
/// </summary>
public static class AuthRateLimitingServiceCollectionExtensions
{
    private const int PermitLimit = 10;

    // Looser than the credential-guessing-sensitive policies above: a refresh token is never a
    // password guess (there's nothing to brute-force, it's an opaque 256-bit random value), so
    // the relevant threat here is a request storm, not credential stuffing. Set high enough that
    // a browser's own automatic background renewal (one call per access-token lifetime) and a
    // handful of legitimate retries never collide with it, even with several users sharing one
    // outbound IP (e.g. behind a NAT/corporate proxy).
    private const int RefreshPermitLimit = 30;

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
            // login attempts, account-creation attempts, specialty-creation attempts, and patient
            // lookups draw down separate 10-requests/minute budgets rather than sharing one
            // counter - the same per-policy isolation the previous in-memory limiters had, now
            // shared across every instance of this API instead of being kept independently by
            // each one.
            options.AddPolicy(RateLimitPolicyNames.Login, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.Login, PermitLimit));
            options.AddPolicy(RateLimitPolicyNames.UserCreation, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.UserCreation, PermitLimit));
            options.AddPolicy(RateLimitPolicyNames.SpecialtyCreation, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.SpecialtyCreation, PermitLimit));
            options.AddPolicy(RateLimitPolicyNames.Refresh, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.Refresh, RefreshPermitLimit));
            options.AddPolicy(RateLimitPolicyNames.PatientLookup, CreatePerIpRedisFixedWindowLimiter(RateLimitPolicyNames.PatientLookup, PermitLimit));
        });

        return services;
    }

    // Partitioned by caller IP, read from HttpContext.Connection.RemoteIpAddress - correct both
    // when this API is reached directly (that property is already the real caller) and behind the
    // nginx reverse proxy in distributed-harness/docker-compose.yml, since the Forwarded Headers
    // middleware registered in Program.cs overwrites it with the real client IP from
    // X-Forwarded-For before this ever runs.
    private static Func<HttpContext, RateLimitPartition<string>> CreatePerIpRedisFixedWindowLimiter(string policyName, int permitLimit)
    {
        return httpContext => RateLimitPartition.Get(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? UnknownClientIpAddress,
            factory: clientIpAddress =>
            {
                var counterStore = httpContext.RequestServices.GetRequiredService<IRateLimitCounterStore>();
                var redisKey = $"{RedisKeyPrefix}{policyName}:{clientIpAddress}";
                return new RedisFixedWindowRateLimiter(redisKey, permitLimit, Window, counterStore);
            });
    }
}
