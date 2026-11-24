using ClinixCore.Domain;
using ClinixCore.Domain.PatientAccess;
using ClinixCore.Domain.Patients;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.PatientAccess;
using ClinixCore.Infrastructure.Patients;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.PatientAccess;

/// <summary>
/// Exercises <see cref="PatientAccessGrantRepository"/> against a real, ephemeral Postgres
/// container - the concurrent-duplicate-grant race it tolerates by design only reproduces against
/// the actual unique index, not against any in-memory substitute.
/// </summary>
public sealed class PatientAccessGrantRepositoryTests : IAsyncLifetime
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
    public async Task Given_TwoRequestsRaceToGrantTheSamePatientGranteePairAfterBothPassedTheirOwnPreCheck_When_TheSecondAddAsyncPersists_Then_DoesNotThrowAndOnlyOneGrantRowExists()
    {
        // Given - both already passed PatientAccessGrantService's own pre-check (no existing grant
        // found) in their own request, so the unique (patient_id, grantee_user_id) constraint is
        // the only thing left to stop the second one - and, unlike every other unique constraint in
        // this project, it's enforced here to make the grant idempotent, not to reject it.
        var admin = new User(Guid.NewGuid(), "Ada", "Admin", "admin@example.com", "hash", Role.Admin, createdBy: null);
        var medic = new User(Guid.NewGuid(), "Mel", "Medic", "medic@example.com", "hash", Role.Medic, admin.Id);
        await CreateUserRepository().AddAsync(admin, CancellationToken.None);
        await CreateUserRepository().AddAsync(medic, CancellationToken.None);

        var patient = new Patient(Guid.NewGuid(), "Ana García", "AB-12345", new DateOnly(1990, 1, 1), phone: null, admin.Id, DateTimeOffset.UtcNow);
        await CreatePatientRepository().AddAsync(patient, CancellationToken.None);

        var firstGrant = new PatientAccessGrant(Guid.NewGuid(), patient.Id, medic.Id, admin.Id, DateTimeOffset.UtcNow);
        var secondGrant = new PatientAccessGrant(Guid.NewGuid(), patient.Id, medic.Id, admin.Id, DateTimeOffset.UtcNow);

        await CreatePatientAccessGrantRepository().AddAsync(firstGrant, CancellationToken.None);

        // When
        var act = () => CreatePatientAccessGrantRepository().AddAsync(secondGrant, CancellationToken.None);

        // Then
        await act();
        var grantsForPatient = await CreatePatientAccessGrantRepository().ListByPatientAsync(patient.Id, 1, 10, CancellationToken.None);
        Assert.Single(grantsForPatient);
    }

    private PatientAccessGrantRepository CreatePatientAccessGrantRepository() => new(CreateDbContext());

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
