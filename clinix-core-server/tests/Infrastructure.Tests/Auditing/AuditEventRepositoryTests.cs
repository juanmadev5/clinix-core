using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Infrastructure.Auditing;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Auditing;

/// <summary>
/// Exercises <see cref="AuditEventRepository"/> against a real, ephemeral Postgres container -
/// in particular the action-prefix match, which only reproduces against a real SQL LIKE
/// translation, not against any in-memory substitute.
/// </summary>
public sealed class AuditEventRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure.
    private const string ClinixCoreSchema = "clinixcore";

    private readonly PostgreSqlContainer _postgresContainer = new PostgreSqlBuilder(PostgresImage).Build();

    private string ConnectionString => $"{_postgresContainer.GetConnectionString()};Search Path={ClinixCoreSchema}";

    public async Task InitializeAsync()
    {
        await _postgresContainer.StartAsync();
        DatabaseMigrator.Migrate(ConnectionString);
    }

    public async Task DisposeAsync() => await _postgresContainer.DisposeAsync();

    [Fact]
    public async Task Given_AnAuditEventWithNullActorAndTarget_When_AddAsyncThenFindViaListAsync_Then_RoundTripsEveryFieldIncludingNulls()
    {
        // Given - the unknown-email login-failure case: no real account was ever resolved.
        var auditEvent = new StoredAuditEvent(
            Guid.NewGuid(), DateTimeOffset.UtcNow, AuditActions.LoginFailed, ActorId: null, ActorRole: null, TargetId: null, TargetType: null);

        // When
        await CreateAuditEventRepository().AddAsync(auditEvent, CancellationToken.None);
        var storedAuditEvents = await CreateAuditEventRepository().ListAsync(new AuditEventListFilter(null, null, null, null), 1, 20, CancellationToken.None);

        // Then
        var storedAuditEvent = Assert.Single(storedAuditEvents);
        Assert.Equal(auditEvent.Id, storedAuditEvent.Id);
        Assert.Equal(auditEvent.Action, storedAuditEvent.Action);
        Assert.Null(storedAuditEvent.ActorId);
        Assert.Null(storedAuditEvent.ActorRole);
        Assert.Null(storedAuditEvent.TargetId);
        Assert.Null(storedAuditEvent.TargetType);
    }

    [Fact]
    public async Task Given_EventsFromDifferentActionFamilies_When_ListAsyncFiltersByActionPrefix_Then_OnlyMatchingFamilyIsReturned()
    {
        // Given
        var loginSucceeded = NewAuditEvent(AuditActions.LoginSucceeded);
        var loginFailed = NewAuditEvent(AuditActions.LoginFailed);
        var patientCreated = NewAuditEvent(AuditActions.PatientCreated);
        await CreateAuditEventRepository().AddAsync(loginSucceeded, CancellationToken.None);
        await CreateAuditEventRepository().AddAsync(loginFailed, CancellationToken.None);
        await CreateAuditEventRepository().AddAsync(patientCreated, CancellationToken.None);

        // When
        var filter = new AuditEventListFilter("auth.", null, null, null);
        var matchingEvents = await CreateAuditEventRepository().ListAsync(filter, 1, 20, CancellationToken.None);
        var matchingCount = await CreateAuditEventRepository().CountAsync(filter, CancellationToken.None);

        // Then
        Assert.Equal(2, matchingCount);
        var matchingIds = matchingEvents.Select(auditEvent => auditEvent.Id).ToList();
        Assert.Contains(loginFailed.Id, matchingIds);
        Assert.Contains(loginSucceeded.Id, matchingIds);
        Assert.DoesNotContain(patientCreated.Id, matchingIds);
    }

    [Fact]
    public async Task Given_EventsFromTwoDifferentActors_When_ListAsyncFiltersByActorId_Then_OnlyThatActorsEventsAreReturned()
    {
        // Given
        var firstActorId = Guid.NewGuid();
        var secondActorId = Guid.NewGuid();
        var firstActorEvent = NewAuditEvent(AuditActions.LoginSucceeded, firstActorId);
        var secondActorEvent = NewAuditEvent(AuditActions.LoginSucceeded, secondActorId);
        await CreateAuditEventRepository().AddAsync(firstActorEvent, CancellationToken.None);
        await CreateAuditEventRepository().AddAsync(secondActorEvent, CancellationToken.None);

        // When
        var filter = new AuditEventListFilter(null, firstActorId, null, null);
        var matchingEvents = await CreateAuditEventRepository().ListAsync(filter, 1, 20, CancellationToken.None);

        // Then
        var matchingEvent = Assert.Single(matchingEvents);
        Assert.Equal(firstActorEvent.Id, matchingEvent.Id);
    }

    [Fact]
    public async Task Given_EventsOutsideAndInsideADateRange_When_ListAsyncFiltersByFromAndTo_Then_OnlyEventsWithinRangeAreReturned()
    {
        // Given
        var now = DateTimeOffset.UtcNow;
        var eventBeforeRange = NewAuditEvent(AuditActions.LoginSucceeded, occurredAt: now.AddDays(-10));
        var eventWithinRange = NewAuditEvent(AuditActions.LoginSucceeded, occurredAt: now.AddDays(-2));
        var eventAfterRange = NewAuditEvent(AuditActions.LoginSucceeded, occurredAt: now.AddDays(10));
        await CreateAuditEventRepository().AddAsync(eventBeforeRange, CancellationToken.None);
        await CreateAuditEventRepository().AddAsync(eventWithinRange, CancellationToken.None);
        await CreateAuditEventRepository().AddAsync(eventAfterRange, CancellationToken.None);

        // When
        var filter = new AuditEventListFilter(null, null, now.AddDays(-5), now.AddDays(5));
        var matchingEvents = await CreateAuditEventRepository().ListAsync(filter, 1, 20, CancellationToken.None);

        // Then
        var matchingEvent = Assert.Single(matchingEvents);
        Assert.Equal(eventWithinRange.Id, matchingEvent.Id);
    }

    private static StoredAuditEvent NewAuditEvent(string action, Guid? actorId = null, DateTimeOffset? occurredAt = null) =>
        new(Guid.NewGuid(), occurredAt ?? DateTimeOffset.UtcNow, action, actorId, actorId is null ? null : Role.Admin, TargetId: null, TargetType: null);

    private AuditEventRepository CreateAuditEventRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
