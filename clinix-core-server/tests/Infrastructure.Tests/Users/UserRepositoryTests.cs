using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Users;

/// <summary>
/// Exercises <see cref="UserRepository"/> against a real, ephemeral Postgres container - the
/// concurrent-duplicate-email race it guards against only reproduces against the actual unique
/// constraint, not against any in-memory substitute. Each test gets its own user to keep the
/// cases independent despite sharing the container's schema.
/// </summary>
public sealed class UserRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure - V001__create_users_table.sql creates "users" wherever the connection's
    // search_path points, exactly like the real deployment's own connection string sets it,
    // rather than a schema-qualified "CREATE TABLE".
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
    public async Task Given_TwoUsersRaceToRegisterTheSameEmail_When_TheSecondAddAsyncSaves_Then_ThrowsEmailAlreadyRegisteredExceptionInsteadOfDbUpdateException()
    {
        // Given - both already passed UserCreationService's pre-check in their own request,
        // so the unique-email constraint is the only thing left to stop the second one.
        const string racedEmail = "racer@example.com";
        var firstUser = new User(Guid.NewGuid(), "First", "Racer", racedEmail, "hash-one", Role.Medic, createdBy: null);
        var secondUser = new User(Guid.NewGuid(), "Second", "Racer", racedEmail, "hash-two", Role.Medic, createdBy: null);

        await CreateRepository().AddAsync(firstUser, CancellationToken.None);

        // When
        var act = () => CreateRepository().AddAsync(secondUser, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<EmailAlreadyRegisteredException>(act);
    }

    [Fact]
    public async Task Given_AnExistingUser_When_DeactivatedThroughTheSameUnitOfWork_Then_TheChangeIsPersisted()
    {
        // Given
        var user = new User(Guid.NewGuid(), "Mary", "Medic", "deactivate-me@example.com", "hash", Role.Medic, createdBy: null);
        await CreateRepository().AddAsync(user, CancellationToken.None);

        // When - FindByIdAsync and UpdateAsync share the same DbContext instance, the same unit of
        // work an actual request would use.
        await using var dbContext = CreateDbContext();
        var repository = new UserRepository(dbContext);
        var trackedUser = await repository.FindByIdAsync(user.Id, CancellationToken.None);
        trackedUser!.Deactivate();
        await repository.UpdateAsync(trackedUser, CancellationToken.None);

        // Then
        var storedUser = await CreateRepository().FindByIdAsync(user.Id, CancellationToken.None);
        Assert.False(storedUser!.IsActive);
    }

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }

    private UserRepository CreateRepository() => new(CreateDbContext());
}
