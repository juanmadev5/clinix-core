using StackExchange.Redis;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// Redis-backed fixed-window counter: every one of this API's instances shares the same counter
/// for a given key instead of each keeping its own, so a rate limit built on this store stays the
/// configured limit regardless of how many instances sit behind a load balancer.
/// </summary>
public sealed class RedisRateLimitCounterStore : IRateLimitCounterStore
{
    // Entirely server-side, so Redis's own single-threaded execution model makes the "is this
    // still under the limit" check and the increment one atomic step - two instances racing the
    // same key can't both read the pre-increment count and then both increment past the limit,
    // the way two separate GET/INCR round trips could.
    private const string IncrementIfUnderLimitScript = """
        local currentCount = tonumber(redis.call('GET', KEYS[1]) or '0')
        if currentCount >= tonumber(ARGV[1]) then
            return { 0, redis.call('PTTL', KEYS[1]) }
        end
        local newCount = redis.call('INCR', KEYS[1])
        if newCount == 1 then
            redis.call('PEXPIRE', KEYS[1], ARGV[2])
        end
        return { 1, redis.call('PTTL', KEYS[1]) }
        """;

    private readonly IConnectionMultiplexer _connectionMultiplexer;

    public RedisRateLimitCounterStore(IConnectionMultiplexer connectionMultiplexer)
    {
        _connectionMultiplexer = connectionMultiplexer;
    }

    public async Task<RateLimitProbe> IncrementAsync(string key, int permitLimit, TimeSpan window)
    {
        var database = _connectionMultiplexer.GetDatabase();
        var scriptResult = await database.ScriptEvaluateAsync(
            IncrementIfUnderLimitScript,
            keys: [(RedisKey)key],
            values: [permitLimit, (long)window.TotalMilliseconds]);

        var resultValues = (long[])scriptResult!;
        var permitAcquired = resultValues[0] == 1;
        var remainingMilliseconds = resultValues[1];

        // PTTL reports -2 when the key doesn't exist and -1 when it has no expiry - neither should
        // happen given every key this script creates is PEXPIRE'd on its first increment, but fall
        // back to the full window rather than a negative/zero RetryAfter if it ever does.
        TimeSpan retryAfter;
        if (remainingMilliseconds > 0)
        {
            retryAfter = TimeSpan.FromMilliseconds(remainingMilliseconds);
        }
        else
        {
            retryAfter = window;
        }

        return new RateLimitProbe(permitAcquired, retryAfter);
    }
}
