using ClinixCore.Api.Correlation;
using ClinixCore.Domain.TechnicalErrors;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace ClinixCore.Api.ErrorHandling;

/// <summary>
/// Last-resort handler for any exception that escapes every other layer - every other, more
/// specific domain exception already has its own IExceptionHandler mapping it to an expected 4xx
/// response, so anything reaching here is a genuine, unanticipated technical failure. Maps it to an
/// RFC 7807 ProblemDetails response and logs it, but never surfaces the raw exception message to
/// the caller. Also persists it as a queryable <see cref="TechnicalError"/> row for the sys_admin
/// observability panel - fire-and-forget, never awaited by <see cref="TryHandleAsync"/>, since the
/// caller's actual ProblemDetails response must never wait on (or fail because of) that Postgres
/// write, particularly when Postgres being unreachable is itself the plausible cause of the original
/// exception. <c>AddExceptionHandler&lt;T&gt;()</c> registers every <see cref="IExceptionHandler"/>,
/// this one included, as a singleton, so <see cref="ITechnicalErrorRepository"/> (scoped, backed by
/// a scoped EF Core DbContext) can't be a constructor dependency here directly - it's resolved from
/// a fresh <see cref="IServiceScopeFactory"/>-created scope per call instead, the same reason
/// <c>Infrastructure.Auditing.PersistingAuditLogger</c> does the same for its own Postgres write.
/// </summary>
public sealed class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    IServiceScopeFactory scopeFactory,
    TimeProvider timeProvider,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    internal const string InternalServerErrorCode = "INTERNAL_SERVER_ERROR";

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        logger.LogError(
            exception,
            "Unhandled exception while processing {RequestMethod} {RequestPath}",
            httpContext.Request.Method,
            httpContext.Request.Path);

        // The technical-error row is built from httpContext synchronously, here, rather than inside
        // the detached task below - httpContext may already be recycled/disposed by the time that
        // task actually runs, since it is never awaited before this method returns.
        var technicalError = BuildTechnicalError(httpContext, exception);
        _ = PersistTechnicalErrorAsync(technicalError);

        httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "An unexpected error occurred.",
                Extensions = { ["code"] = InternalServerErrorCode }
            }
        });
    }

    private TechnicalError BuildTechnicalError(HttpContext httpContext, Exception exception)
    {
        var correlationId = httpContext.Response.Headers.TryGetValue(CorrelationIdMiddleware.HeaderName, out var correlationIdHeader)
            ? correlationIdHeader.ToString()
            : null;

        return new TechnicalError(
            Guid.NewGuid(),
            timeProvider.GetUtcNow(),
            exception.GetType().Name,
            TechnicalErrorMessageSanitizer.Sanitize(exception.Message),
            httpContext.Request.Path,
            httpContext.Request.Method,
            correlationId);
    }

    /// <summary>
    /// Runs detached from <see cref="TryHandleAsync"/> - see this class's own remarks. Uses its own
    /// DI scope rather than any request-scoped one, since this can still be running after the
    /// response above has already been written and the request's own scope disposed; and
    /// <see cref="CancellationToken.None"/> rather than the request's own token, since the
    /// diagnostics row should still be written even for an aborted request. A persistence failure is
    /// only ever logged, never rethrown - there is no observer left on this detached task to catch it.
    /// </summary>
    private async Task PersistTechnicalErrorAsync(TechnicalError technicalError)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var technicalErrorRepository = scope.ServiceProvider.GetRequiredService<ITechnicalErrorRepository>();
            await technicalErrorRepository.AddAsync(technicalError, CancellationToken.None);
        }
        catch (Exception persistenceException)
        {
            logger.LogWarning(persistenceException, "Failed to persist a technical-error record to Postgres");
        }
    }
}
