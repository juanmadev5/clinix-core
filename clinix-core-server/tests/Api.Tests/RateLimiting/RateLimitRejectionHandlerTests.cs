using System.Threading.RateLimiting;
using ClinixCore.Api.RateLimiting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.DependencyInjection;

namespace ClinixCore.Api.Tests.RateLimiting;

public sealed class RateLimitRejectionHandlerTests
{
    private static DefaultHttpContext HttpContextWithProblemDetailsService()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddProblemDetails();

        return new DefaultHttpContext
        {
            RequestServices = services.BuildServiceProvider()
        };
    }

    // A real, exhausted FixedWindowRateLimiter produces a genuinely rejected (unacquired) lease
    // carrying the framework's own RetryAfter metadata, exactly what OnRejected receives at
    // runtime - a hand-written fake RateLimitLease would only test our own assumptions about it.
    private static RateLimitLease RejectedLease()
    {
        using var limiter = new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
        {
            PermitLimit = 1,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });

        limiter.AttemptAcquire(1);
        return limiter.AttemptAcquire(1);
    }

    [Fact]
    public async Task Given_RejectedLease_When_WriteRejectionAsync_Then_SetsTooManyRequestsStatusCode()
    {
        // Given
        var context = new OnRejectedContext
        {
            HttpContext = HttpContextWithProblemDetailsService(),
            Lease = RejectedLease()
        };

        // When
        await RateLimitRejectionHandler.WriteRejectionAsync(context, CancellationToken.None);

        // Then
        Assert.Equal(StatusCodes.Status429TooManyRequests, context.HttpContext.Response.StatusCode);
    }

    [Fact]
    public async Task Given_RejectedLease_When_WriteRejectionAsync_Then_SetsRetryAfterHeaderFromLeaseMetadata()
    {
        // Given
        var context = new OnRejectedContext
        {
            HttpContext = HttpContextWithProblemDetailsService(),
            Lease = RejectedLease()
        };

        // When
        await RateLimitRejectionHandler.WriteRejectionAsync(context, CancellationToken.None);

        // Then
        Assert.True(context.HttpContext.Response.Headers.ContainsKey("Retry-After"));
    }
}
