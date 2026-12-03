using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Patients;

/// <summary>
/// Basic patient registration, listing, and lookup by id - identification only (full name, date of birth,
/// phone), not the full historia clínica. Which roles may call this at all is a flat,
/// institution-mode-independent list (reception, medic, special),
/// enforced entirely by PatientsController's own <c>[Authorize(Roles = "...")]</c>; unlike
/// Specialties/MedicSchedules there is no finer-grained, per-request rule left for this service to
/// enforce. <paramref name="actingUserRole"/> is only carried for audit purposes, not for any
/// permission decision this service makes itself.
/// </summary>
public interface IPatientService
{
    Task<PatientResponse> RegisterPatientAsync(
        CreatePatientRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    /// <summary>
    /// Lists patients, most recently registered first, narrowed to those whose full name or
    /// document id contains <paramref name="search"/> (case-insensitively, after trimming) when
    /// one is given. A blank <paramref name="search"/> is the same as none.
    /// </summary>
    Task<PagedResponse<PatientResponse>> ListPatientsAsync(string? search, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one patient's identification, throwing
    /// ClinixCore.Domain.Patients.PatientNotFoundException if no patient has that id.
    /// </summary>
    Task<PatientResponse> GetPatientAsync(Guid patientId, CancellationToken cancellationToken);
}
