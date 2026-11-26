using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Corridors;

namespace ClinixCore.Application.Corridors;

public sealed class ConsultorioService(
    IConsultorioRepository consultorioRepository,
    ICorridorRepository corridorRepository,
    IAuditLogger auditLogger) : IConsultorioService
{
    public async Task<ConsultorioResponse> CreateConsultorioAsync(
        Guid corridorId, CreateConsultorioRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        await EnsureCorridorExistsAsync(corridorId, cancellationToken);

        var alreadyRegistered = await consultorioRepository.ExistsByNumberAsync(request.Number, cancellationToken);
        if (alreadyRegistered)
        {
            throw new ConsultorioNumberAlreadyRegisteredException();
        }

        var newConsultorio = new Consultorio(Guid.NewGuid(), corridorId, request.Number, actingUserId, DateTimeOffset.UtcNow);
        await consultorioRepository.AddAsync(newConsultorio, cancellationToken);

        auditLogger.LogAction(new AuditEvent(
            AuditActions.ConsultorioCreated, actingUserId, actingUserRole, newConsultorio.Id, AuditTargetTypes.Consultorio));

        return ToResponse(newConsultorio);
    }

    public async Task<PagedResponse<ConsultorioResponse>> ListConsultoriosAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var consultorios = await consultorioRepository.ListByCorridorAsync(corridorId, safePage, safePageSize, cancellationToken);
        var totalCount = await consultorioRepository.CountByCorridorAsync(corridorId, cancellationToken);

        var items = consultorios.Select(ToResponse).ToList();

        return new PagedResponse<ConsultorioResponse>(items, safePage, safePageSize, totalCount);
    }

    private async Task EnsureCorridorExistsAsync(Guid corridorId, CancellationToken cancellationToken)
    {
        var corridor = await corridorRepository.FindByIdAsync(corridorId, cancellationToken);
        if (corridor is null)
        {
            throw new CorridorNotFoundException();
        }
    }

    private static ConsultorioResponse ToResponse(Consultorio consultorio) =>
        new(consultorio.Id, consultorio.CorridorId, consultorio.Number);
}
