using ClinixCore.Domain;
using ClinixCore.Domain.Corridors;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Corridors;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Corridors;

/// <summary>
/// Exercises <see cref="ConsultingRoomRepository"/> against a real, ephemeral Postgres container -
/// the concurrent-duplicate-number race it guards against only reproduces against the actual
/// institution-wide unique index, not against any in-memory substitute.
/// </summary>
public sealed class ConsultingRoomRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure - the migration scripts create their tables wherever the connection's
    // search_path points, exactly like the real deployment's own connection string sets it, rather
    // than a schema-qualified "CREATE TABLE".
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
    public async Task Given_TwoConsultingRoomsInDifferentCorridorsRaceToRegisterTheSameNumber_When_TheSecondAddAsyncSaves_Then_ThrowsConsultingRoomNumberAlreadyRegisteredExceptionInsteadOfDbUpdateException()
    {
        // Given - both already passed ConsultingRoomService's own pre-check in their own request,
        // so the institution-wide unique index on "number" is the only thing left to stop the
        // second one, even though the two consulting rooms belong to different corridors.
        var creatingUser = new User(Guid.NewGuid(), "Dan", "Display", "display@example.com", "hash", Role.Display, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);

        var firstCorridor = new Corridor(Guid.NewGuid(), "North Wing", creatingUser.Id, DateTimeOffset.UtcNow);
        var secondCorridor = new Corridor(Guid.NewGuid(), "South Wing", creatingUser.Id, DateTimeOffset.UtcNow);
        await CreateCorridorRepository().AddAsync(firstCorridor, CancellationToken.None);
        await CreateCorridorRepository().AddAsync(secondCorridor, CancellationToken.None);

        var firstConsultingRoom = new ConsultingRoom(Guid.NewGuid(), firstCorridor.Id, 5, creatingUser.Id, DateTimeOffset.UtcNow);
        var secondConsultingRoom = new ConsultingRoom(Guid.NewGuid(), secondCorridor.Id, 5, creatingUser.Id, DateTimeOffset.UtcNow);

        await CreateConsultingRoomRepository().AddAsync(firstConsultingRoom, CancellationToken.None);

        // When
        var act = () => CreateConsultingRoomRepository().AddAsync(secondConsultingRoom, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<ConsultingRoomNumberAlreadyRegisteredException>(act);
    }

    private ConsultingRoomRepository CreateConsultingRoomRepository() => new(CreateDbContext());

    private CorridorRepository CreateCorridorRepository() => new(CreateDbContext());

    private UserRepository CreateUserRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
