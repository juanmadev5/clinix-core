using ClinixCore.Domain.TechnicalErrors;
using ClinixCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ClinixCore.Infrastructure.TechnicalErrors;

public sealed class TechnicalErrorRepository(ClinixCoreDbContext dbContext) : ITechnicalErrorRepository
{
    public async Task AddAsync(TechnicalError technicalError, CancellationToken cancellationToken)
    {
        await dbContext.TechnicalErrors.AddAsync(technicalError, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TechnicalError>> ListAsync(TechnicalErrorListFilter filter, int page, int pageSize, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.TechnicalErrors, filter)
            .OrderByDescending(technicalError => technicalError.OccurredAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

    public async Task<int> CountAsync(TechnicalErrorListFilter filter, CancellationToken cancellationToken) =>
        await ApplyFilter(dbContext.TechnicalErrors, filter).CountAsync(cancellationToken);

    private static IQueryable<TechnicalError> ApplyFilter(IQueryable<TechnicalError> technicalErrors, TechnicalErrorListFilter filter)
    {
        if (filter.From is { } from)
        {
            technicalErrors = technicalErrors.Where(technicalError => technicalError.OccurredAt >= from);
        }

        if (filter.To is { } to)
        {
            technicalErrors = technicalErrors.Where(technicalError => technicalError.OccurredAt <= to);
        }

        return technicalErrors;
    }
}
