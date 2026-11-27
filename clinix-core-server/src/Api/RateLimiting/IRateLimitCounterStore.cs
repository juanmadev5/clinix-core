namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// The result of probing/advancing a rate-limit counter for one window: whether the permit was
/// acquired, and - only when it wasn't - how long until the window resets.
/// </summary>
public readonly record struct RateLimitProbe(bool PermitAcquired, TimeSpan RetryAfter);

/// <summary>
/// Atomically checks and, if still under the limit, advances a named counter for a fixed time
/// window. Abstracts the storage backend so the counting logic itself (and the RateLimiter built
/// on top of it) can be unit-tested without a real Redis instance.
/// </summary>
public interface IRateLimitCounterStore
{
    /// <summary>
    /// Advances <paramref name="key"/>'s counter for the current <paramref name="window"/> unless
    /// it has already reached <paramref name="permitLimit"/>, in which case the counter is left
    /// unchanged and the attempt is reported as not acquired.
    /// </summary>
    Task<RateLimitProbe> IncrementAsync(string key, int permitLimit, TimeSpan window);
}
