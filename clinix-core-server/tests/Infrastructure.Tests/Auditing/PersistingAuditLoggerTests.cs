using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Infrastructure.Auditing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace ClinixCore.Infrastructure.Tests.Auditing;

/// <summary>
/// Confirms <see cref="PersistingAuditLogger"/>'s best-effort contract: a Postgres write failure
/// must never throw back to <see cref="PersistingAuditLogger.LogAction"/>'s caller, nor stop the
/// console sink from still receiving the same event.
/// </summary>
public sealed class PersistingAuditLoggerTests
{
    [Fact]
    public async Task Given_ThePostgresWriteThrows_When_LogAction_Then_DoesNotThrowButStillLogsToConsoleAndWarnsOnTheFailure()
    {
        // Given
        var capturingConsoleLogger = new CapturingLogger<SerilogAuditLogger>();
        var consoleAuditLogger = new SerilogAuditLogger(capturingConsoleLogger);

        var persistenceAttempted = new TaskCompletionSource();
        var throwingAuditEventRepository = new ThrowingAuditEventRepository(persistenceAttempted);

        var services = new ServiceCollection();
        services.AddScoped<IAuditEventRepository>(_ => throwingAuditEventRepository);
        using var serviceProvider = services.BuildServiceProvider();

        var capturingWarningLogger = new CapturingLogger<PersistingAuditLogger>();
        var sut = new PersistingAuditLogger(
            consoleAuditLogger,
            serviceProvider.GetRequiredService<IServiceScopeFactory>(),
            TimeProvider.System,
            capturingWarningLogger);

        var auditEvent = new AuditEvent(AuditActions.LoginSucceeded, Guid.NewGuid(), Role.Admin, TargetId: null, TargetType: null);

        // When
        sut.LogAction(auditEvent);

        // Then - LogAction itself never threw, the console sink already has its entry, and the
        // detached Postgres write (awaited here only so the assertion below isn't racing it) ends
        // in a logged warning rather than an unobserved/rethrown exception.
        Assert.Single(capturingConsoleLogger.Entries);
        await persistenceAttempted.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await WaitUntilAsync(() => capturingWarningLogger.Entries.Count > 0, TimeSpan.FromSeconds(5));

        var warningEntry = Assert.Single(capturingWarningLogger.Entries);
        Assert.Equal(LogLevel.Warning, warningEntry.Level);
    }

    private static async Task WaitUntilAsync(Func<bool> condition, TimeSpan timeout)
    {
        var deadline = DateTime.UtcNow + timeout;
        while (!condition() && DateTime.UtcNow < deadline)
        {
            await Task.Delay(10);
        }
    }

    /// <summary>
    /// Hand-rolled fake rather than a mocking library (Infrastructure.Tests has no Moq reference,
    /// and introducing one for a single test isn't warranted) - always throws, signalling via
    /// <paramref name="persistenceAttempted"/> so the test can wait for the throw to actually
    /// happen before asserting on its effects.
    /// </summary>
    private sealed class ThrowingAuditEventRepository(TaskCompletionSource persistenceAttempted) : IAuditEventRepository
    {
        public Task AddAsync(StoredAuditEvent auditEvent, CancellationToken cancellationToken)
        {
            persistenceAttempted.TrySetResult();
            throw new InvalidOperationException("Postgres is unreachable");
        }

        public Task<IReadOnlyList<StoredAuditEvent>> ListAsync(AuditEventListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
            throw new NotSupportedException("Not used by this test.");

        public Task<int> CountAsync(AuditEventListFilter filter, CancellationToken cancellationToken) =>
            throw new NotSupportedException("Not used by this test.");
    }

    private sealed record CapturedLogEntry(LogLevel Level, string Message);

    /// <summary>
    /// Minimal <see cref="ILogger{TCategoryName}"/> test double that records each call's level and
    /// formatted message, without routing through a real Serilog pipeline - mirrors the one in
    /// SerilogAuditLoggerTests, kept local to this test class rather than shared, consistent with
    /// this test project's existing per-class self-containment (e.g. every Infrastructure.Tests
    /// repository test class owns its own Postgres container setup rather than a shared base).
    /// </summary>
    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<CapturedLogEntry> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            lock (Entries)
            {
                Entries.Add(new CapturedLogEntry(logLevel, formatter(state, exception)));
            }
        }
    }
}
