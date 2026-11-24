using ClinixCore.Domain;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;
using ClinixCore.Infrastructure.MedicSpecialties;
using ClinixCore.Infrastructure.Persistence;
using ClinixCore.Infrastructure.Persistence.Migrations;
using ClinixCore.Infrastructure.Specialties;
using ClinixCore.Infrastructure.Users;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;

namespace ClinixCore.Infrastructure.Tests.MedicSpecialties;

/// <summary>
/// Exercises <see cref="MedicSpecialtyRepository"/> against a real, ephemeral Postgres container -
/// the full-replace transaction and the cascade-delete FK behavior only reproduce against the
/// actual schema, not against any in-memory substitute.
/// </summary>
public sealed class MedicSpecialtyRepositoryTests : IAsyncLifetime
{
    // Matches the postgres:16-alpine image this project's real shared dev Postgres runs on - the
    // parameterless PostgreSqlBuilder() ctor is obsolete.
    private const string PostgresImage = "postgres:16-alpine";

    // Mirrors ClinixCore.Infrastructure.Persistence.SchemaNames.ClinixCore, which is internal to
    // Infrastructure - V004__create_medic_specialties_table.sql creates its table wherever the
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
    public async Task Given_MedicAlreadyHasEnabledSpecialties_When_ReplaceSpecialtiesAsyncIsCalledWithANewSet_Then_OnlyTheNewSetRemains()
    {
        // Given
        var medic = await CreateMedicAsync();
        var cardiology = await CreateSpecialtyAsync("Cardiología", medic.Id);
        var pediatrics = await CreateSpecialtyAsync("Pediatría", medic.Id);

        var originalSpecialties = new List<MedicSpecialty> { new(Guid.NewGuid(), medic.Id, cardiology.Id, 30) };
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(medic.Id, originalSpecialties, CancellationToken.None);

        var replacementSpecialties = new List<MedicSpecialty> { new(Guid.NewGuid(), medic.Id, pediatrics.Id, 20) };

        // When
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(medic.Id, replacementSpecialties, CancellationToken.None);

        // Then
        var storedSpecialties = await CreateMedicSpecialtyRepository().GetSpecialtiesAsync(medic.Id, CancellationToken.None);
        Assert.Single(storedSpecialties);
        Assert.Equal(pediatrics.Id, storedSpecialties[0].SpecialtyId);
    }

    [Fact]
    public async Task Given_MedicAlreadyHasEnabledSpecialties_When_ReplaceSpecialtiesAsyncFailsAtTheDatabaseLevel_Then_OriginalSpecialtiesRemainIntact()
    {
        // Given - two entries for the same specialty_id bypass the service's own duplicate check
        // (FluentValidation runs before the repository is ever called), but the table's own
        // UNIQUE (medic_id, specialty_id) constraint still rejects it partway through the insert
        // half of the replace, after the delete half has already run - this proves the whole
        // replace is one atomic transaction, not that app-level validation alone protects the data.
        var medic = await CreateMedicAsync();
        var cardiology = await CreateSpecialtyAsync("Cardiología", medic.Id);
        var pediatrics = await CreateSpecialtyAsync("Pediatría", medic.Id);

        var originalSpecialties = new List<MedicSpecialty> { new(Guid.NewGuid(), medic.Id, cardiology.Id, 30) };
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(medic.Id, originalSpecialties, CancellationToken.None);

        var invalidReplacementSpecialties = new List<MedicSpecialty>
        {
            new(Guid.NewGuid(), medic.Id, pediatrics.Id, 20),
            new(Guid.NewGuid(), medic.Id, pediatrics.Id, 25)
        };

        // When
        var act = () => CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(medic.Id, invalidReplacementSpecialties, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<DbUpdateException>(act);
        var storedSpecialties = await CreateMedicSpecialtyRepository().GetSpecialtiesAsync(medic.Id, CancellationToken.None);
        Assert.Single(storedSpecialties);
        Assert.Equal(cardiology.Id, storedSpecialties[0].SpecialtyId);
    }

    [Fact]
    public async Task Given_MedicHasEnabledSpecialties_When_TheMedicUserIsDeleted_Then_TheirEnabledSpecialtiesAreDeletedToo()
    {
        // Given - cascade delete: an enablement row has no independent meaning once its médico is
        // gone, so it's removed together rather than left orphaned. The specialty is created by a
        // separate admin, not the médico being deleted, so only the medic_specialties FK (not the
        // unrelated specialties.created_by FK) is exercised here.
        var medic = await CreateMedicAsync();
        var admin = await CreateAdminAsync();
        var cardiology = await CreateSpecialtyAsync("Cardiología", admin.Id);
        var specialties = new List<MedicSpecialty> { new(Guid.NewGuid(), medic.Id, cardiology.Id, 30) };
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(medic.Id, specialties, CancellationToken.None);

        // When
        await using var dbContext = CreateDbContext();
        dbContext.Users.Remove(medic);
        await dbContext.SaveChangesAsync();

        // Then
        var storedSpecialties = await CreateMedicSpecialtyRepository().GetSpecialtiesAsync(medic.Id, CancellationToken.None);
        Assert.Empty(storedSpecialties);
    }

    [Fact]
    public async Task Given_OneActiveAndOneDeactivatedMedicEnabledForTheSameSpecialty_When_ListingOrCountingBySpecialty_Then_OnlyTheActiveOneIsIncluded()
    {
        // Given - a deactivated médico must never show up as bookable, even though their
        // enablement row isn't deleted.
        var activeMedic = await CreateMedicAsync();
        var deactivatedMedic = await CreateMedicAsync("deactivated-medic@example.com");
        await using var dbContext = CreateDbContext();
        var trackedDeactivatedMedic = await dbContext.Users.SingleAsync(user => user.Id == deactivatedMedic.Id);
        trackedDeactivatedMedic.Deactivate();
        await dbContext.SaveChangesAsync();

        var cardiology = await CreateSpecialtyAsync("Cardiología", activeMedic.Id);
        var specialties = new List<MedicSpecialty>
        {
            new(Guid.NewGuid(), activeMedic.Id, cardiology.Id, 30),
            new(Guid.NewGuid(), deactivatedMedic.Id, cardiology.Id, 30)
        };
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(activeMedic.Id, [specialties[0]], CancellationToken.None);
        await CreateMedicSpecialtyRepository().ReplaceSpecialtiesAsync(deactivatedMedic.Id, [specialties[1]], CancellationToken.None);

        // When
        var medicIds = await CreateMedicSpecialtyRepository().ListMedicIdsBySpecialtyAsync(cardiology.Id, page: 1, pageSize: 20, CancellationToken.None);
        var totalCount = await CreateMedicSpecialtyRepository().CountMedicsBySpecialtyAsync(cardiology.Id, CancellationToken.None);

        // Then
        Assert.Single(medicIds);
        Assert.Equal(activeMedic.Id, medicIds[0]);
        Assert.Equal(1, totalCount);
    }

    private async Task<User> CreateMedicAsync(string email = "medic@example.com")
    {
        var medic = new User(Guid.NewGuid(), "Mary", "Medic", email, "hash", Role.Medic, createdBy: null);
        await CreateUserRepository().AddAsync(medic, CancellationToken.None);
        return medic;
    }

    private async Task<User> CreateAdminAsync()
    {
        var admin = new User(Guid.NewGuid(), "Ann", "Admin", "admin@example.com", "hash", Role.Admin, createdBy: null);
        await CreateUserRepository().AddAsync(admin, CancellationToken.None);
        return admin;
    }

    private async Task<Specialty> CreateSpecialtyAsync(string name, Guid createdBy)
    {
        var specialty = new Specialty(Guid.NewGuid(), name, createdBy, DateTimeOffset.UtcNow);
        await CreateSpecialtyRepository().AddAsync(specialty, CancellationToken.None);
        return specialty;
    }

    private UserRepository CreateUserRepository() => new(CreateDbContext());

    private SpecialtyRepository CreateSpecialtyRepository() => new(CreateDbContext());

    private MedicSpecialtyRepository CreateMedicSpecialtyRepository() => new(CreateDbContext());

    private ClinixCoreDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ClinixCoreDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        return new ClinixCoreDbContext(options);
    }
}
