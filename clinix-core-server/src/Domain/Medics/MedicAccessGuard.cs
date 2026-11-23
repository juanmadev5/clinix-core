using ClinixCore.Domain.Users;

namespace ClinixCore.Domain.Medics;

/// <summary>
/// The permission check always runs before resolving the target médico, so a request about a
/// médico id that doesn't actually exist still gets rejected on permission grounds (403) when the
/// acting user could never have been allowed regardless of who that id belongs to - only once
/// permission passes does a nonexistent/wrong-role target surface as 404.
/// </summary>
public sealed class MedicAccessGuard(
    IUserRepository userRepository,
    IInstitutionModeProvider institutionModeProvider) : IMedicAccessGuard
{
    public async Task EnsureCanViewAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var isAllowed = actingUserRole == Role.Admin || (actingUserRole == Role.Medic && actingUserId == medicId);
        if (!isAllowed)
        {
            throw new MedicConfigurationNotAllowedException();
        }

        await EnsureMedicExistsAsync(medicId, cancellationToken);
    }

    public async Task EnsureCanConfigureAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken)
    {
        var isClinicMode = await institutionModeProvider.IsClinicModeAsync(cancellationToken);

        bool isAllowed;
        if (isClinicMode)
        {
            isAllowed = actingUserRole == Role.Admin;
        }
        else
        {
            isAllowed = actingUserRole == Role.Medic && actingUserId == medicId;
        }

        if (!isAllowed)
        {
            throw new MedicConfigurationNotAllowedException();
        }

        await EnsureMedicExistsAsync(medicId, cancellationToken);
    }

    private async Task EnsureMedicExistsAsync(Guid medicId, CancellationToken cancellationToken)
    {
        var medic = await userRepository.FindByIdAsync(medicId, cancellationToken);
        if (medic is null || medic.Role != Role.Medic)
        {
            throw new MedicNotFoundException();
        }
    }
}
