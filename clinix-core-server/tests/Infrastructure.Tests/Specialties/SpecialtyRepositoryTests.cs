using ClinixCore.Domain;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Specialties;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Specialties;

/// <summary>
/// Exercises <see cref="SpecialtyRepository"/> against a real, ephemeral Postgres container - the
/// concurrent-duplicate-name race it guards against only reproduces against the actual
/// case-insensitive unique index, not against any in-memory substitute.
/// </summary>
public sealed class SpecialtyRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure - V001__create_users_table.sql/V002__create_specialties_table.sql create their
    // tables wherever the connection's search_path points, exactly like the real deployment's own
    // connection string sets it, rather than a schema-qualified "CREATE TABLE".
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
    public async Task Given_TwoSpecialtiesRaceToRegisterTheSameNameDifferingOnlyByCase_When_TheSecondAddAsyncSaves_Then_ThrowsSpecialtyNameAlreadyRegisteredExceptionInsteadOfDbUpdateException()
    {
        // Given - both already passed SpecialtyService's pre-check in their own request, so the
        // case-insensitive unique index on lower(name) is the only thing left to stop the second
        // one. created_by references an existing user, so one is persisted first to satisfy the FK.
        var creatingUser = new User(Guid.NewGuid(), "Ann", "Admin", "creator@example.com", "hash", Role.Admin, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);

        var firstSpecialty = new Specialty(Guid.NewGuid(), "Cardiología", creatingUser.Id, DateTimeOffset.UtcNow);
        var secondSpecialty = new Specialty(Guid.NewGuid(), "cardiología", creatingUser.Id, DateTimeOffset.UtcNow);

        await CreateSpecialtyRepository().AddAsync(firstSpecialty, CancellationToken.None);

        // When
        var act = () => CreateSpecialtyRepository().AddAsync(secondSpecialty, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<SpecialtyNameAlreadyRegisteredException>(act);
    }

    private SpecialtyRepository CreateSpecialtyRepository() => new(CreateDbContext());

    private UserRepository CreateUserRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
