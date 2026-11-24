using ClinixCore.Domain;
using ClinixCore.Domain.MedicSchedules;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.MedicSchedules;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.MedicSchedules;

/// <summary>
/// Exercises <see cref="MedicScheduleRepository"/> against a real, ephemeral Postgres container -
/// the full-replace transaction and the cascade-delete FK behavior only reproduce against the
/// actual schema, not against any in-memory substitute.
/// </summary>
public sealed class MedicScheduleRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure - V003__create_medic_schedule_blocks_table.sql creates its table wherever the
    // connection's search_path points, exactly like the real deployment's own connection string
    // sets it, rather than a schema-qualified "CREATE TABLE".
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
    public async Task Given_MedicAlreadyHasBlocks_When_ReplaceScheduleAsyncIsCalledWithANewSet_Then_OnlyTheNewSetRemains()
    {
        // Given
        var medic = await CreateMedicAsync();
        var originalBlocks = new List<MedicScheduleBlock>
        {
            new(Guid.NewGuid(), medic.Id, DayOfWeek.Monday, new TimeOnly(9, 0), new TimeOnly(13, 0))
        };
        await CreateMedicScheduleRepository().ReplaceScheduleAsync(medic.Id, originalBlocks, CancellationToken.None);

        var replacementBlocks = new List<MedicScheduleBlock>
        {
            new(Guid.NewGuid(), medic.Id, DayOfWeek.Wednesday, new TimeOnly(10, 0), new TimeOnly(12, 0))
        };

        // When
        await CreateMedicScheduleRepository().ReplaceScheduleAsync(medic.Id, replacementBlocks, CancellationToken.None);

        // Then
        var storedBlocks = await CreateMedicScheduleRepository().GetScheduleAsync(medic.Id, CancellationToken.None);
        Assert.Single(storedBlocks);
        Assert.Equal(DayOfWeek.Wednesday, storedBlocks[0].DayOfWeek);
    }

    [Fact]
    public async Task Given_MedicAlreadyHasBlocks_When_ReplaceScheduleAsyncFailsAtTheDatabaseLevel_Then_OriginalBlocksRemainIntact()
    {
        // Given - a start_time at or after its end_time bypasses the service's own validation
        // (FluentValidation runs before the repository is ever called), but the table's own
        // CHECK (start_time < end_time) constraint still rejects it partway through the insert
        // half of the replace, after the delete half has already run - this proves the whole
        // replace is one atomic transaction, not that app-level validation alone protects the data.
        var medic = await CreateMedicAsync();
        var originalBlocks = new List<MedicScheduleBlock>
        {
            new(Guid.NewGuid(), medic.Id, DayOfWeek.Monday, new TimeOnly(9, 0), new TimeOnly(13, 0))
        };
        await CreateMedicScheduleRepository().ReplaceScheduleAsync(medic.Id, originalBlocks, CancellationToken.None);

        var invalidReplacementBlocks = new List<MedicScheduleBlock>
        {
            new(Guid.NewGuid(), medic.Id, DayOfWeek.Wednesday, new TimeOnly(13, 0), new TimeOnly(9, 0))
        };

        // When
        var act = () => CreateMedicScheduleRepository().ReplaceScheduleAsync(medic.Id, invalidReplacementBlocks, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<DbUpdateException>(act);
        var storedBlocks = await CreateMedicScheduleRepository().GetScheduleAsync(medic.Id, CancellationToken.None);
        Assert.Single(storedBlocks);
        Assert.Equal(DayOfWeek.Monday, storedBlocks[0].DayOfWeek);
    }

    [Fact]
    public async Task Given_MedicHasScheduleBlocks_When_TheMedicUserIsDeleted_Then_TheirScheduleBlocksAreDeletedToo()
    {
        // Given - cascade delete: a schedule block has no independent meaning once its médico is
        // gone, so it's removed together rather than left orphaned.
        var medic = await CreateMedicAsync();
        var blocks = new List<MedicScheduleBlock>
        {
            new(Guid.NewGuid(), medic.Id, DayOfWeek.Monday, new TimeOnly(9, 0), new TimeOnly(13, 0))
        };
        await CreateMedicScheduleRepository().ReplaceScheduleAsync(medic.Id, blocks, CancellationToken.None);

        // When
        await using var dbContext = CreateDbContext();
        dbContext.Users.Remove(medic);
        await dbContext.SaveChangesAsync();

        // Then
        var storedBlocks = await CreateMedicScheduleRepository().GetScheduleAsync(medic.Id, CancellationToken.None);
        Assert.Empty(storedBlocks);
    }

    private async Task<User> CreateMedicAsync()
    {
        var medic = new User(Guid.NewGuid(), "Mary", "Medic", "medic@example.com", "hash", Role.Medic, createdBy: null);
        await CreateUserRepository().AddAsync(medic, CancellationToken.None);
        return medic;
    }

    private UserRepository CreateUserRepository() => new(CreateDbContext());

    private MedicScheduleRepository CreateMedicScheduleRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
