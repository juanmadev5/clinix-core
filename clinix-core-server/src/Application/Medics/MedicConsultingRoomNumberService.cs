using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Medics;

public sealed class MedicConsultingRoomNumberService(
    IUserRepository userRepository,
    IMedicAccessGuard medicAccessGuard,
    IAuditLogger auditLogger) : IMedicConsultingRoomNumberService
{
    public async Task<MedicConsultingRoomNumberResponse> AssignConsultingRoomNumberAsync(
        Guid medicId,
        AssignConsultingRoomNumberRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanConfigureAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        // The guard above already confirmed medicId resolves to an existing médico, so this
        // second lookup is guaranteed to succeed - it's needed because the guard itself only
        // validates, it doesn't hand back the resolved User to mutate.
        var medic = await userRepository.FindByIdAsync(medicId, cancellationToken)
            ?? throw new MedicNotFoundException();

        medic.AssignConsultingRoomNumber(request.ConsultingRoomNumber);
        await userRepository.UpdateAsync(medic, cancellationToken);

        auditLogger.LogAction(new AuditEvent(
            AuditActions.MedicConsultingRoomNumberAssigned, actingUserId, actingUserRole, medic.Id, AuditTargetTypes.Medic));

        return new MedicConsultingRoomNumberResponse(medic.Id, medic.ConsultingRoomNumber);
    }

    public async Task<MedicConsultingRoomNumberResponse> GetConsultingRoomNumberAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanViewAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        // Same reasoning as AssignConsultingRoomNumberAsync: the guard only validates, it doesn't
        // hand back the resolved User whose number is being read.
        var medic = await userRepository.FindByIdAsync(medicId, cancellationToken)
            ?? throw new MedicNotFoundException();

        return new MedicConsultingRoomNumberResponse(medic.Id, medic.ConsultingRoomNumber);
    }
}
