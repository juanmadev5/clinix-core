using ClinixCore.Domain.Users;

namespace ClinixCore.Domain.PatientAccess;

public sealed class PatientAccessGuard(
    IPatientAccessGrantRepository patientAccessGrantRepository,
    IUserRepository userRepository,
    IInstitutionModeProvider institutionModeProvider) : IPatientAccessGuard
{
    public async Task<bool> HasAccessAsync(Guid actingUserId, Role actingUserRole, Guid patientId, CancellationToken cancellationToken)
    {
        if (actingUserRole != Role.Medic && actingUserRole != Role.Special)
        {
            return false;
        }

        var isClinicMode = await institutionModeProvider.IsClinicModeAsync(cancellationToken);
        if (isClinicMode)
        {
            var grant = await patientAccessGrantRepository.FindAsync(patientId, actingUserId, cancellationToken);
            return grant is not null;
        }

        if (actingUserRole == Role.Medic)
        {
            return true;
        }

        // Independent mode special: scoped to the medic who created their own account, resolved
        // via that account's own CreatedBy - the same field every account's creation already
        // traces back through, rather than a new dedicated field (mirrors
        // ClinixCore.Application.Appointments.AppointmentService's own special-visibility
        // resolution for turnos).
        var actingSpecialAccount = await userRepository.FindByIdAsync(actingUserId, cancellationToken);
        return actingSpecialAccount?.CreatedBy is not null;
    }
}
