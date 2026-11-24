using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Infrastructure.Auditing;
using Microsoft.Extensions.Logging;

namespace ClinixCore.Infrastructure.Tests.Auditing;

/// <summary>
/// Confirms <see cref="SerilogAuditLogger"/> actually emits one <see cref="LogLevel.Information"/>
/// log line per <see cref="AuditEvent"/>, carrying every field as a named structured property -
/// not just that it compiles against <see cref="ILogger{TCategoryName}"/>. There's no existing
/// precedent in this codebase for asserting on ILogger output, so this uses the simplest reasonable
/// verification: a small in-memory fake <see cref="ILogger{TCategoryName}"/> that captures what was
/// logged, rather than a mock whose generic <c>Log&lt;TState&gt;</c> call is awkward to assert on
/// with Moq.
/// </summary>
public sealed class SerilogAuditLoggerTests
{
    [Fact]
    public void Given_AuditEvent_When_LogAction_Then_EmitsInformationLevelLogWithStructuredProperties()
    {
        // Given
        var capturingLogger = new CapturingLogger<SerilogAuditLogger>();
        var sut = new SerilogAuditLogger(capturingLogger);
        var actorId = Guid.NewGuid();
        var targetId = Guid.NewGuid();
        var auditEvent = new AuditEvent(AuditActions.UserCreated, actorId, Role.Admin, targetId, AuditTargetTypes.User);

        // When
        sut.LogAction(auditEvent);

        // Then
        var entry = Assert.Single(capturingLogger.Entries);
        Assert.Equal(LogLevel.Information, entry.Level);
        Assert.Equal(AuditActions.UserCreated, entry.Properties["Action"]);
        Assert.Equal(actorId, entry.Properties["ActorId"]);
        Assert.Equal(Role.Admin, entry.Properties["ActorRole"]);
        Assert.Equal(AuditTargetTypes.User, entry.Properties["TargetType"]);
        Assert.Equal(targetId, entry.Properties["TargetId"]);
    }

    [Fact]
    public void Given_AuditEventWithNullActor_When_LogAction_Then_PropertiesCarryNullRatherThanThrowing()
    {
        // Given - the unknown-email login-failure case: no real account was ever resolved, so
        // ActorId/ActorRole are genuinely absent, not just zero/default.
        var capturingLogger = new CapturingLogger<SerilogAuditLogger>();
        var sut = new SerilogAuditLogger(capturingLogger);
        var auditEvent = new AuditEvent(AuditActions.LoginFailed, ActorId: null, ActorRole: null, TargetId: null, TargetType: null);

        // When
        sut.LogAction(auditEvent);

        // Then
        var entry = Assert.Single(capturingLogger.Entries);
        Assert.Equal(AuditActions.LoginFailed, entry.Properties["Action"]);
        Assert.Null(entry.Properties["ActorId"]);
        Assert.Null(entry.Properties["ActorRole"]);
    }

    private sealed record CapturedLogEntry(LogLevel Level, string Message, IReadOnlyDictionary<string, object?> Properties);

    /// <summary>
    /// Minimal <see cref="ILogger{TCategoryName}"/> test double that records each call's level,
    /// formatted message, and structured message-template properties, without routing through a
    /// real Serilog pipeline.
    /// </summary>
    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<CapturedLogEntry> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            var properties = (state as IReadOnlyList<KeyValuePair<string, object?>>)?
                .ToDictionary(property => property.Key, property => property.Value)
                ?? new Dictionary<string, object?>();

            Entries.Add(new CapturedLogEntry(logLevel, formatter(state, exception), properties));
        }
    }
}
