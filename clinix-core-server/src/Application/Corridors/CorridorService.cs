using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Corridors;

namespace ClinixCore.Application.Corridors;

public sealed class CorridorService(
    ICorridorRepository corridorRepository,
    IAuditLogger auditLogger) : ICorridorService
{
    public async Task<CorridorResponse> CreateCorridorAsync(
        CreateCorridorRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var trimmedName = request.Name.Trim();

        var newCorridor = new Corridor(Guid.NewGuid(), trimmedName, actingUserId, DateTimeOffset.UtcNow);
        await corridorRepository.AddAsync(newCorridor, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.CorridorCreated, actingUserId, actingUserRole, newCorridor.Id, AuditTargetTypes.Corridor));

        return ToResponse(newCorridor);
    }

    public async Task<PagedResponse<CorridorResponse>> ListCorridorsAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var corridors = await corridorRepository.ListAsync(safePage, safePageSize, cancellationToken);
        var totalCount = await corridorRepository.CountAsync(cancellationToken);

        var items = corridors.Select(ToResponse).ToList();

        return new PagedResponse<CorridorResponse>(items, safePage, safePageSize, totalCount);
    }

    private static CorridorResponse ToResponse(Corridor corridor) => new(corridor.Id, corridor.Name);
}
