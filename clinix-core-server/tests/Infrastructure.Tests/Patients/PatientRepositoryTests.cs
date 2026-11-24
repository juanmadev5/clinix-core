using ClinixCore.Domain;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Patients;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.Patients;

/// <summary>
/// Exercises <see cref="PatientRepository"/> against a real, ephemeral Postgres container - the
/// concurrent-duplicate-document-id race it guards against only reproduces against the actual
/// case-insensitive unique index, not against any in-memory substitute.
/// </summary>
public sealed class PatientRepositoryTests : IAsyncLifetime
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
    public async Task Given_TwoPatientsRaceToRegisterTheSameDocumentIdDifferingOnlyByCase_When_TheSecondAddAsyncSaves_Then_ThrowsPatientDocumentIdAlreadyRegisteredExceptionInsteadOfDbUpdateException()
    {
        // Given - both already passed PatientService's pre-check in their own request, so the
        // case-insensitive unique index on lower(document_id) is the only thing left to stop the
        // second one. created_by references an existing user, so one is persisted first to satisfy
        // the FK.
        var creatingUser = new User(Guid.NewGuid(), "Rita", "Reception", "creator@example.com", "hash", Role.Reception, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);

        var dateOfBirth = new DateOnly(1990, 1, 1);
        var firstPatient = new Patient(Guid.NewGuid(), "Ana García", "AB-12345", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        var secondPatient = new Patient(Guid.NewGuid(), "Another García", "ab-12345", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);

        await CreatePatientRepository().AddAsync(firstPatient, CancellationToken.None);

        // When
        var act = () => CreatePatientRepository().AddAsync(secondPatient, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<PatientDocumentIdAlreadyRegisteredException>(act);
    }

    private PatientRepository CreatePatientRepository() => new(CreateDbContext());

    private UserRepository CreateUserRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
