using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Corridors;

namespace ClinixCore.Application.Corridors;

public sealed class ConsultingRoomService(
    IConsultingRoomRepository consultingRoomRepository,
    ICorridorRepository corridorRepository,
    IAuditLogger auditLogger) : IConsultingRoomService
{
    public async Task<ConsultingRoomResponse> CreateConsultingRoomAsync(
        Guid corridorId, CreateConsultingRoomRequest request, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        await EnsureCorridorExistsAsync(corridorId, cancellationToken);

        var alreadyRegistered = await consultingRoomRepository.ExistsByNumberAsync(request.Number, cancellationToken);
        if (alreadyRegistered)
        {
            throw new ConsultingRoomNumberAlreadyRegisteredException();
        }

        var newConsultingRoom = new ConsultingRoom(Guid.NewGuid(), corridorId, request.Number, actingUserId, DateTimeOffset.UtcNow);
        await consultingRoomRepository.AddAsync(newConsultingRoom, cancellationToken);

        auditLogger.LogAction(new AuditEvent(
            AuditActions.ConsultingRoomCreated, actingUserId, actingUserRole, newConsultingRoom.Id, AuditTargetTypes.ConsultingRoom));

        return ToResponse(newConsultingRoom);
    }

    public async Task<PagedResponse<ConsultingRoomResponse>> ListConsultingRoomsAsync(
        Guid corridorId, int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var consultingRooms = await consultingRoomRepository.ListByCorridorAsync(corridorId, safePage, safePageSize, cancellationToken);
        var totalCount = await consultingRoomRepository.CountByCorridorAsync(corridorId, cancellationToken);

        var items = consultingRooms.Select(ToResponse).ToList();

        return new PagedResponse<ConsultingRoomResponse>(items, safePage, safePageSize, totalCount);
    }

    private async Task EnsureCorridorExistsAsync(Guid corridorId, CancellationToken cancellationToken)
    {
        var corridor = await corridorRepository.FindByIdAsync(corridorId, cancellationToken);
        if (corridor is null)
        {
            throw new CorridorNotFoundException();
        }
    }

    private static ConsultingRoomResponse ToResponse(ConsultingRoom consultingRoom) =>
        new(consultingRoom.Id, consultingRoom.CorridorId, consultingRoom.Number);
}
