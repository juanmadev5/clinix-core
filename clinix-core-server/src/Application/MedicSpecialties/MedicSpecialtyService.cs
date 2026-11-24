using ClinixCore.Application.Pagination;
using ClinixCore.Domain;
using ClinixCore.Domain.Auditing;
using ClinixCore.Domain.MedicSpecialties;
using ClinixCore.Domain.Medics;
using ClinixCore.Domain.Specialties;

namespace ClinixCore.Application.MedicSpecialties;

public sealed class MedicSpecialtyService(
    IMedicSpecialtyRepository medicSpecialtyRepository,
    ISpecialtyRepository specialtyRepository,
    IMedicAccessGuard medicAccessGuard,
    IAuditLogger auditLogger) : IMedicSpecialtyService
{
    public async Task<IReadOnlyList<MedicSpecialtyResponse>> ReplaceSpecialtiesAsync(
        Guid medicId,
        ReplaceMedicSpecialtiesRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanConfigureAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        var requestedSpecialtyIds = request.Specialties.Select(enablement => enablement.SpecialtyId).ToList();
        var existingSpecialties = await specialtyRepository.FindByIdsAsync(requestedSpecialtyIds, cancellationToken);
        if (existingSpecialties.Count != requestedSpecialtyIds.Count)
        {
            throw new UnknownSpecialtyException();
        }

        var specialtyNamesById = existingSpecialties.ToDictionary(specialty => specialty.Id, specialty => specialty.Name);

        var medicSpecialties = request.Specialties
            .Select(enablement => new MedicSpecialty(Guid.NewGuid(), medicId, enablement.SpecialtyId, enablement.ConsultationDurationMinutes))
            .ToList();

        await medicSpecialtyRepository.ReplaceSpecialtiesAsync(medicId, medicSpecialties, cancellationToken);

        auditLogger.LogAction(new AuditEvent(AuditActions.MedicSpecialtyReplaced, actingUserId, actingUserRole, medicId, AuditTargetTypes.Medic));

        return medicSpecialties.Select(medicSpecialty => ToResponse(medicSpecialty, specialtyNamesById)).ToList();
    }

    public async Task<PagedResponse<MedicSpecialtyResponse>> GetSpecialtiesAsync(
        Guid medicId,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        await medicAccessGuard.EnsureCanViewAsync(medicId, actingUserId, actingUserRole, cancellationToken);

        var medicSpecialties = await medicSpecialtyRepository.GetSpecialtiesAsync(medicId, cancellationToken);
        var specialtyIds = medicSpecialties.Select(medicSpecialty => medicSpecialty.SpecialtyId).ToList();
        var specialties = await specialtyRepository.FindByIdsAsync(specialtyIds, cancellationToken);
        var specialtyNamesById = specialties.ToDictionary(specialty => specialty.Id, specialty => specialty.Name);

        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, PaginationDefaults.MaxPageSize);

        var pagedSpecialties = medicSpecialties
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(medicSpecialty => ToResponse(medicSpecialty, specialtyNamesById))
            .ToList();

        return new PagedResponse<MedicSpecialtyResponse>(pagedSpecialties, safePage, safePageSize, medicSpecialties.Count);
    }

    private static MedicSpecialtyResponse ToResponse(MedicSpecialty medicSpecialty, IReadOnlyDictionary<Guid, string> specialtyNamesById) =>
        new(medicSpecialty.SpecialtyId, specialtyNamesById[medicSpecialty.SpecialtyId], medicSpecialty.ConsultationDurationMinutes);
}
