using ClinixCore.Application.Pagination;

namespace ClinixCore.Application.Patients;

/// <summary>
/// Basic patient registration and listing - identification only (full name, date of birth,
/// phone), not the full historia clínica. Which roles may call this at all is a flat,
/// institution-mode-independent list (reception, medic, special - see docs/PROJECT.md §2/§4),
/// enforced entirely by PatientsController's own <c>[Authorize(Roles = "...")]</c>; unlike
/// Specialties/MedicSchedules there is no finer-grained, per-request rule left for this service to
/// enforce.
/// </summary>
public interface IPatientService
{
    Task<PatientResponse> RegisterPatientAsync(
        CreatePatientRequest request,
        Guid actingUserId,
        CancellationToken cancellationToken);

    Task<PagedResponse<PatientResponse>> ListPatientsAsync(int page, int pageSize, CancellationToken cancellationToken);
}
