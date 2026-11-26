using ClinixCore.Application.Pagination;
using ClinixCore.Domain.TechnicalErrors;

namespace ClinixCore.Application.TechnicalErrors;

/// <summary>
/// Read-only query path for the sys_admin observability panel's technical-errors view.
/// </summary>
public sealed class TechnicalErrorService(ITechnicalErrorRepository technicalErrorRepository) : ITechnicalErrorService
{
    public async Task<PagedResponse<TechnicalErrorResponse>> ListTechnicalErrorsAsync(
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var filter = new TechnicalErrorListFilter(from, to);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var technicalErrors = await technicalErrorRepository.ListAsync(filter, safePage, safePageSize, cancellationToken);
        var totalCount = await technicalErrorRepository.CountAsync(filter, cancellationToken);

        var items = technicalErrors.Select(ToResponse).ToList();

        return new PagedResponse<TechnicalErrorResponse>(items, safePage, safePageSize, totalCount);
    }

    private static TechnicalErrorResponse ToResponse(TechnicalError technicalError) =>
        new(technicalError.Id, technicalError.ExceptionType, technicalError.Message, technicalError.RequestPath, technicalError.RequestMethod, technicalError.CorrelationId, technicalError.OccurredAt);
}
