using ClinixCore.Domain;

namespace ClinixCore.Application.Medics;

/// <summary>
/// Reads, assigns, or clears a médico's own consulting room number - a plain integer, decoupled
/// from the display-managed pasillo/consulting-room catalog. Permission follows the exact same
/// view/configure split every other médico-scoped configuration resource uses; see
/// <see cref="MedicConsultingRoomNumberService"/>.
/// </summary>
public interface IMedicConsultingRoomNumberService
{
    Task<MedicConsultingRoomNumberResponse> GetConsultingRoomNumberAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<MedicConsultingRoomNumberResponse> AssignConsultingRoomNumberAsync(
        Guid medicId,
        AssignConsultingRoomNumberRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);
}
