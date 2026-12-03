using ClinixCore.Domain.Users;

namespace ClinixCore.Domain.Appointments;

public sealed class AppointmentAccessGuard(IInstitutionModeProvider institutionModeProvider) : IAppointmentAccessGuard
{
    public async Task<bool> CanManageAsync(Role actingUserRole, CancellationToken cancellationToken)
    {
        var isClinicMode = await institutionModeProvider.IsClinicModeAsync(cancellationToken);

        return isClinicMode
            ? actingUserRole == Role.Reception
            : actingUserRole is Role.Medic or Role.Special;
    }

    public async Task EnsureCanManageAsync(Role actingUserRole, CancellationToken cancellationToken)
    {
        if (!await CanManageAsync(actingUserRole, cancellationToken))
        {
            throw new AppointmentActionNotAllowedException();
        }
    }
}
