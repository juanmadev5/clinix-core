using ClinixCore.Domain.TechnicalErrors;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.TechnicalErrors;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.TechnicalErrors;

/// <summary>
/// Exercises <see cref="TechnicalErrorRepository"/> against a real, ephemeral Postgres container -
/// new storage behavior nothing else already covers.
/// </summary>
public sealed class TechnicalErrorRepositoryTests : IAsyncLifetime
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
    public async Task Given_ATechnicalErrorWithNoCorrelationId_When_AddAsyncThenListAsync_Then_RoundTripsEveryFieldIncludingTheNullOne()
    {
        // Given
        var technicalError = new TechnicalError(
            Guid.NewGuid(), DateTimeOffset.UtcNow, nameof(InvalidOperationException), "Something failed.", "/api/v1/patients", "GET", CorrelationId: null);

        // When
        await CreateTechnicalErrorRepository().AddAsync(technicalError, CancellationToken.None);
        var storedErrors = await CreateTechnicalErrorRepository().ListAsync(new TechnicalErrorListFilter(null, null), 1, 20, CancellationToken.None);

        // Then
        var storedError = Assert.Single(storedErrors);
        Assert.Equal(technicalError.Id, storedError.Id);
        Assert.Equal(technicalError.ExceptionType, storedError.ExceptionType);
        Assert.Equal(technicalError.Message, storedError.Message);
        Assert.Equal(technicalError.RequestPath, storedError.RequestPath);
        Assert.Equal(technicalError.RequestMethod, storedError.RequestMethod);
        Assert.Null(storedError.CorrelationId);
    }

    [Fact]
    public async Task Given_ErrorsOutsideAndInsideADateRange_When_ListAsyncFiltersByFromAndTo_Then_OnlyErrorsWithinRangeAreReturned()
    {
        // Given
        var now = DateTimeOffset.UtcNow;
        var errorBeforeRange = NewTechnicalError(now.AddDays(-10));
        var errorWithinRange = NewTechnicalError(now.AddDays(-2));
        var errorAfterRange = NewTechnicalError(now.AddDays(10));
        await CreateTechnicalErrorRepository().AddAsync(errorBeforeRange, CancellationToken.None);
        await CreateTechnicalErrorRepository().AddAsync(errorWithinRange, CancellationToken.None);
        await CreateTechnicalErrorRepository().AddAsync(errorAfterRange, CancellationToken.None);

        // When
        var filter = new TechnicalErrorListFilter(now.AddDays(-5), now.AddDays(5));
        var matchingErrors = await CreateTechnicalErrorRepository().ListAsync(filter, 1, 20, CancellationToken.None);
        var matchingCount = await CreateTechnicalErrorRepository().CountAsync(filter, CancellationToken.None);

        // Then
        Assert.Equal(1, matchingCount);
        var matchingError = Assert.Single(matchingErrors);
        Assert.Equal(errorWithinRange.Id, matchingError.Id);
    }

    private static TechnicalError NewTechnicalError(DateTimeOffset occurredAt) =>
        new(Guid.NewGuid(), occurredAt, nameof(InvalidOperationException), "Something failed.", "/api/v1/patients", "GET", CorrelationId: null);

    private TechnicalErrorRepository CreateTechnicalErrorRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
