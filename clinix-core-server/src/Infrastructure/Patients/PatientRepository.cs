using ClinixCore.Domain.Patients;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace ClinixCore.Infrastructure.Patients;

public sealed class PatientRepository(ClinixCoreDbContext dbContext) : IPatientRepository
{
    // Postgres' own default LIKE escape character, passed explicitly so a search term containing a
    // literal '%' or '_' (or the escape character itself) is matched literally instead of being
    // treated as a wildcard.
    private const string LikeEscapeCharacter = "\\";

    /// <summary>
    /// Persists a new <see cref="Patient"/>. Throws <see cref="PatientDocumentIdAlreadyRegisteredException"/>
    /// not only when a pre-check already found a conflicting document id, but also when two
    /// concurrent registrations race past that pre-check and the case-insensitive unique index
    /// rejects this one at the database - the Postgres-specific exception type never leaves this
    /// method.
    /// </summary>
    public async Task AddAsync(Patient patient, CancellationToken cancellationToken)
    {
        await dbContext.Patients.AddAsync(patient, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueDocumentIdViolation(exception))
        {
            throw new PatientDocumentIdAlreadyRegisteredException();
        }
    }

    private static bool IsUniqueDocumentIdViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    public async Task<bool> ExistsByNormalizedDocumentIdAsync(string normalizedDocumentId, CancellationToken cancellationToken) =>
        await dbContext.Patients.AnyAsync(patient => patient.DocumentId.ToLower() == normalizedDocumentId, cancellationToken);

    public async Task<Patient?> FindByNormalizedDocumentIdAsync(string normalizedDocumentId, CancellationToken cancellationToken) =>
        await dbContext.Patients.SingleOrDefaultAsync(patient => patient.DocumentId.ToLower() == normalizedDocumentId, cancellationToken);

    public async Task<Patient?> FindByIdAsync(Guid id, CancellationToken cancellationToken) =>
        await dbContext.Patients.SingleOrDefaultAsync(patient => patient.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Patient>> FindByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken cancellationToken) =>
        await dbContext.Patients.Where(patient => ids.Contains(patient.Id)).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Patient>> ListAsync(PatientListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Patients, filter)
            .OrderByDescending(patient => patient.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(PatientListFilter filter, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.Patients, filter).CountAsync(cancellationToken);

    /// <summary>
    /// A search term becomes a case-insensitive "contains" ILIKE against both full name and
    /// document id - the form the pg_trgm GIN indexes created by
    /// V025__add_patient_search_trigram_indexes.sql can serve, unlike a lower()-then-compare or a
    /// strpos() call, which always fall back to a sequential scan.
    /// </summary>
    private static IQueryable<Patient> ApplyFilter(IQueryable<Patient> patients, PatientListFilter filter)
    {
        if (filter.SearchTerm is not { } searchTerm)
        {
            return patients;
        }

        var containsPattern = $"%{EscapeLikeWildcards(searchTerm)}%";

        return patients.Where(patient =>
            EF.Functions.ILike(patient.FullName, containsPattern, LikeEscapeCharacter)
            || EF.Functions.ILike(patient.DocumentId, containsPattern, LikeEscapeCharacter));
    }

    private static string EscapeLikeWildcards(string searchTerm) =>
        searchTerm
            .Replace(LikeEscapeCharacter, LikeEscapeCharacter + LikeEscapeCharacter, StringComparison.Ordinal)
            .Replace("%", LikeEscapeCharacter + "%", StringComparison.Ordinal)
            .Replace("_", LikeEscapeCharacter + "_", StringComparison.Ordinal);
}
