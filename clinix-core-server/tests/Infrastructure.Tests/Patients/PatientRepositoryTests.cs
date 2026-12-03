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

    [Fact]
    public async Task Given_PatientRegisteredWithMixedCaseDocumentId_When_FindByNormalizedDocumentIdAsync_Then_FindsThatPatientAndNoOther()
    {
        // Given
        var creatingUser = new User(Guid.NewGuid(), "Rita", "Reception", "lookup-creator@example.com", "hash", Role.Reception, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);

        var dateOfBirth = new DateOnly(1990, 1, 1);
        var targetPatient = new Patient(Guid.NewGuid(), "Ana García", "Xy-98765", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        var otherPatient = new Patient(Guid.NewGuid(), "Bruno Díaz", "XY-98766", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        await CreatePatientRepository().AddAsync(targetPatient, CancellationToken.None);
        await CreatePatientRepository().AddAsync(otherPatient, CancellationToken.None);

        // When
        var foundPatient = await CreatePatientRepository().FindByNormalizedDocumentIdAsync(
            PatientDocumentIdNormalizer.Normalize("XY-98765"), CancellationToken.None);

        // Then
        Assert.NotNull(foundPatient);
        Assert.Equal(targetPatient.Id, foundPatient.Id);
    }

    [Fact]
    public async Task Given_NoPatientWithThatDocumentId_When_FindByNormalizedDocumentIdAsync_Then_ReturnsNull()
    {
        // Given - an empty registry for this exact document id; the container is shared with the
        // other tests in this class, so a random id guarantees no accidental match.
        var unregisteredDocumentId = PatientDocumentIdNormalizer.Normalize(Guid.NewGuid().ToString());

        // When
        var foundPatient = await CreatePatientRepository().FindByNormalizedDocumentIdAsync(unregisteredDocumentId, CancellationToken.None);

        // Then
        Assert.Null(foundPatient);
    }

    [Theory]
    [InlineData("garc")]
    [InlineData("GARCÍA")]
    [InlineData("ab-12")]
    [InlineData("B-123")]
    public async Task Given_PatientsRegistered_When_ListAndCountWithASearchTermContainedInNameOrDocumentIdInAnyCase_Then_OnlyThatPatientMatches(string searchTerm)
    {
        // Given
        var creatingUser = new User(Guid.NewGuid(), "Rita", "Reception", "search-creator@example.com", "hash", Role.Reception, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);
        var dateOfBirth = new DateOnly(1990, 1, 1);
        var targetPatient = new Patient(Guid.NewGuid(), "Ana García", "AB-12345", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        var otherPatient = new Patient(Guid.NewGuid(), "Bruno Díaz", "ZZ-99999", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        await CreatePatientRepository().AddAsync(targetPatient, CancellationToken.None);
        await CreatePatientRepository().AddAsync(otherPatient, CancellationToken.None);
        var filter = new PatientListFilter(searchTerm);

        // When
        var matchingPatients = await CreatePatientRepository().ListAsync(filter, page: 1, pageSize: 20, CancellationToken.None);
        var matchingCount = await CreatePatientRepository().CountAsync(filter, CancellationToken.None);

        // Then
        var matchingPatient = Assert.Single(matchingPatients);
        Assert.Equal(targetPatient.Id, matchingPatient.Id);
        Assert.Equal(1, matchingCount);
    }

    [Theory]
    [InlineData("b_1")]
    [InlineData("b%1")]
    public async Task Given_ASearchTermContainingALikeWildcard_When_ListAsync_Then_TheWildcardIsMatchedLiterally(string searchTerm)
    {
        // Given - "ABX12" would match an unescaped "b_1"/"b%1" pattern too; only the document id
        // that literally contains the wildcard character may match.
        var creatingUser = new User(Guid.NewGuid(), "Rita", "Reception", "wildcard-creator@example.com", "hash", Role.Reception, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);
        var dateOfBirth = new DateOnly(1990, 1, 1);
        var literalUnderscorePatient = new Patient(Guid.NewGuid(), "Carla Ruiz", "AB_12", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        var literalPercentPatient = new Patient(Guid.NewGuid(), "Diego Sosa", "AB%12", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        var wildcardOnlyPatient = new Patient(Guid.NewGuid(), "Elena Paz", "ABX12", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        await CreatePatientRepository().AddAsync(literalUnderscorePatient, CancellationToken.None);
        await CreatePatientRepository().AddAsync(literalPercentPatient, CancellationToken.None);
        await CreatePatientRepository().AddAsync(wildcardOnlyPatient, CancellationToken.None);

        // When
        var matchingPatients = await CreatePatientRepository().ListAsync(new PatientListFilter(searchTerm), page: 1, pageSize: 20, CancellationToken.None);

        // Then
        var matchingPatient = Assert.Single(matchingPatients);
        Assert.Contains(searchTerm[1], matchingPatient.DocumentId);
    }

    [Fact]
    public async Task Given_NoSearchTerm_When_ListAsync_Then_ReturnsEveryPatientMostRecentlyRegisteredFirst()
    {
        // Given
        var creatingUser = new User(Guid.NewGuid(), "Rita", "Reception", "nosearch-creator@example.com", "hash", Role.Reception, createdBy: null);
        await CreateUserRepository().AddAsync(creatingUser, CancellationToken.None);
        var dateOfBirth = new DateOnly(1990, 1, 1);
        var olderPatient = new Patient(Guid.NewGuid(), "Ana García", "OLD-1", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow.AddMinutes(-5));
        var newerPatient = new Patient(Guid.NewGuid(), "Bruno Díaz", "NEW-1", dateOfBirth, phone: null, creatingUser.Id, DateTimeOffset.UtcNow);
        await CreatePatientRepository().AddAsync(olderPatient, CancellationToken.None);
        await CreatePatientRepository().AddAsync(newerPatient, CancellationToken.None);

        // When
        var listedPatients = await CreatePatientRepository().ListAsync(new PatientListFilter(SearchTerm: null), page: 1, pageSize: 20, CancellationToken.None);

        // Then
        Assert.Equal([newerPatient.Id, olderPatient.Id], listedPatients.Select(patient => patient.Id));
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
