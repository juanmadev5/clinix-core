using System.Threading.RateLimiting;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// A per-partition <see cref="RateLimiter"/> whose state lives in Redis via
/// <see cref="IRateLimitCounterStore"/> instead of in process memory, so the same fixed window is
/// enforced consistently across every instance of this API behind a load balancer rather than
/// each instance keeping (and enforcing) its own independent count.
/// </summary>
public sealed class RedisFixedWindowRateLimiter : RateLimiter
{
    private readonly string _partitionKey;
    private readonly int _permitLimit;
    private readonly TimeSpan _window;
    private readonly IRateLimitCounterStore _counterStore;

    public RedisFixedWindowRateLimiter(string partitionKey, int permitLimit, TimeSpan window, IRateLimitCounterStore counterStore)
    {
        _partitionKey = partitionKey;
        _permitLimit = permitLimit;
        _window = window;
        _counterStore = counterStore;
    }

    public override TimeSpan? IdleDuration => null;

    public override RateLimiterStatistics? GetStatistics() => null;

    protected override RateLimitLease AttemptAcquireCore(int permitCount)
    {
        // ASP.NET Core's rate-limiting middleware always tries this synchronous path first, even
        // for a distributed limiter whose actual state lives in Redis - blocking on the async
        // round trip here is safe under Kestrel, which (unlike classic ASP.NET) has no
        // SynchronizationContext to deadlock a blocked continuation against.
        var probe = _counterStore.IncrementAsync(_partitionKey, _permitLimit, _window).GetAwaiter().GetResult();
        return CreateLease(probe);
    }

    protected override async ValueTask<RateLimitLease> AcquireAsyncCore(int permitCount, CancellationToken cancellationToken)
    {
        var probe = await _counterStore.IncrementAsync(_partitionKey, _permitLimit, _window);
        return CreateLease(probe);
    }

    private static RateLimitLease CreateLease(RateLimitProbe probe)
    {
        if (probe.PermitAcquired)
        {
            return new RedisRateLimitLease(isAcquired: true, retryAfter: null);
        }

        return new RedisRateLimitLease(isAcquired: false, probe.RetryAfter);
    }
}
