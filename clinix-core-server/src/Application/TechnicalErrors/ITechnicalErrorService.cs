using ClinixCore.Application.Pagination;

namespace ClinixCore.Application.TechnicalErrors;

public interface ITechnicalErrorService
{
    Task<PagedResponse<TechnicalErrorResponse>> ListTechnicalErrorsAsync(
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
