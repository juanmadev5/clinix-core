using System.Threading.RateLimiting;

namespace ClinixCore.Api.RateLimiting;

/// <summary>
/// The lease <see cref="RedisFixedWindowRateLimiter"/> hands back - acquired, or rejected with the
/// <see cref="MetadataName.RetryAfter"/> metadata <see cref="RateLimitRejectionHandler"/> already
/// reads to set the response's Retry-After header.
/// </summary>
public sealed class RedisRateLimitLease : RateLimitLease
{
    private readonly TimeSpan? _retryAfter;

    public RedisRateLimitLease(bool isAcquired, TimeSpan? retryAfter)
    {
        IsAcquired = isAcquired;
        _retryAfter = retryAfter;
    }

    public override bool IsAcquired { get; }

    public override IEnumerable<string> MetadataNames =>
        _retryAfter.HasValue ? [MetadataName.RetryAfter.Name] : [];

    public override bool TryGetMetadata(string metadataName, out object? metadata)
    {
        if (_retryAfter.HasValue && metadataName == MetadataName.RetryAfter.Name)
        {
            metadata = _retryAfter.Value;
            return true;
        }

        metadata = null;
        return false;
    }
}
