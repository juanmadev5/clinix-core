using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.Specialties;
using ClinixCore.Domain.Users;

namespace ClinixCore.Application.Specialties;

/// <summary>
/// Enforces which single role may create a specialty under the current institution mode: admin
/// when any admin account exists (clinic case), or the lone médico when none does (independent
/// case). At most one medic account can ever exist while no admin exists - sys_admin creates
/// exactly one initial account ever, and a lone medic with no admin can only ever create special
/// accounts, never another medic - so "role is medic and no admin exists" already uniquely
/// identifies that one médico, with no further check needed. The permission check always runs
/// before the duplicate-name check, so a rejection never reveals whether the requested name is
/// already registered. Listing has no finer-grained rule than the controller's own role check, so
/// it isn't re-checked here.
/// </summary>
public sealed class SpecialtyService(
    ISpecialtyRepository specialtyRepository,
    IInstitutionModeProvider institutionModeProvider,
    IAuditLogger auditLogger) : ISpecialtyService
{
    public async Task<SpecialtyResponse> CreateSpecialtyAsync(
        CreateSpecialtyRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await EnsureCreationIsAllowedAsync(actingUserRole, cancellationToken);

        var trimmedName = request.Name.Trim();
        var normalizedName = SpecialtyNameNormalizer.Normalize(trimmedName);
        var alreadyRegistered = await specialtyRepository.ExistsByNormalizedNameAsync(normalizedName, cancellationToken);
        if (alreadyRegistered)
        {
            throw new SpecialtyNameAlreadyRegisteredException();
        }

        var newSpecialty = new Specialty(Guid.NewGuid(), trimmedName, actingUserId, DateTimeOffset.UtcNow);
        await specialtyRepository.AddAsync(newSpecialty, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.SpecialtyCreated, actingUserId, actingUserRole, newSpecialty.Id, AuditTargetTypes.Specialty));

        return new SpecialtyResponse(newSpecialty.Id, newSpecialty.Name);
    }

    public async Task<PagedResponse<SpecialtyResponse>> ListSpecialtiesAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var specialties = await specialtyRepository.ListAsync(safePage, safePageSize, cancellationToken);
        var totalCount = await specialtyRepository.CountAsync(cancellationToken);

        var items = specialties
            .Select(specialty => new SpecialtyResponse(specialty.Id, specialty.Name))
            .ToList();

        return new PagedResponse<SpecialtyResponse>(items, safePage, safePageSize, totalCount);
    }

    private async Task EnsureCreationIsAllowedAsync(Role actingUserRole, CancellationToken cancellationToken)
    {
        var isAllowed = actingUserRole switch
        {
            Role.Admin => true,
            Role.Medic => !await institutionModeProvider.IsClinicModeAsync(cancellationToken),
            _ => false
        };

        if (!isAllowed)
        {
            throw new SpecialtyCreationNotAllowedException();
        }
    }
}
