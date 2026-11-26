using ClinixCore.Application.Pagination;

namespace ClinixCore.Application.Auditing;

public interface IAuditEventService
{
    Task<PagedResponse<AuditEventResponse>> ListAuditEventsAsync(
        string? actionPrefix,
        Guid? actorId,
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
