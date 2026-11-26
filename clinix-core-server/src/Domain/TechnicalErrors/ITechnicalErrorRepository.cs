namespace ClinixCore.Domain.TechnicalErrors;

/// <summary>
/// Persists and queries <see cref="TechnicalError"/> rows - the durable, queryable backing for the
/// sys_admin observability panel's technical-errors view.
/// </summary>
public interface ITechnicalErrorRepository
{
    Task AddAsync(TechnicalError technicalError, CancellationToken cancellationToken);

    Task<IReadOnlyList<TechnicalError>> ListAsync(TechnicalErrorListFilter filter, int page, int pageSize, CancellationToken cancellationToken);

    Task<int> CountAsync(TechnicalErrorListFilter filter, CancellationToken cancellationToken);
}
