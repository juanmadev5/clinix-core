using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Medics;

public sealed class MedicConsultorioNumberService(
    IUserRepository userRepository,
    IMedicAccessGuard medicAccessGuard,
    IAuditLogger auditLogger) : IMedicConsultorioNumberService
{
    public async Task<MedicConsultorioNumberResponse> AssignConsultorioNumberAsync(
        Guid medicId,
        AssignConsultorioNumberRequest request,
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

        medic.AssignConsultorioNumber(request.ConsultorioNumber);
        await userRepository.UpdateAsync(medic, cancellationToken);

        auditLogger.LogAction(new AuditEvent(
            AuditActions.MedicConsultorioNumberAssigned, actingUserId, actingUserRole, medic.Id, AuditTargetTypes.Medic));

        return new MedicConsultorioNumberResponse(medic.Id, medic.ConsultorioNumber);
    }
}
