using ClinixCore.Domain.Users;

namespace ClinixCore.Domain.Appointments;

public sealed class AppointmentAccessGuard(IInstitutionModeProvider institutionModeProvider) : IAppointmentAccessGuard
{
    public async Task EnsureCanManageAsync(Role actingUserRole, CancellationToken cancellationToken)
    {
        var isClinicMode = await institutionModeProvider.IsClinicModeAsync(cancellationToken);

        bool isAllowed;
        if (isClinicMode)
        {
            isAllowed = actingUserRole == Role.Reception;
        }
        else
        {
            isAllowed = actingUserRole == Role.Medic || actingUserRole == Role.Special;
        }

        if (!isAllowed)
        {
            throw new AppointmentActionNotAllowedException();
        }
    }
}
