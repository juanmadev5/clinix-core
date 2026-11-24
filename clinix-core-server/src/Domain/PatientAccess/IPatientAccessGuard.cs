namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// The single access gate every clinical-data feature (diagnósticos, recetas, alergias, adjuntos)
/// must call before reading or writing anything about a patient's historia clínica.
/// </summary>
public interface IPatientAccessGuard
{
    /// <summary>
    /// Whether the acting user may access the given patient's historia clínica. sys_admin, admin,
    /// reception, and display can never access it, regardless of institution mode or any grant - no
    /// exceptions, and no grant lookup is even attempted for them. In independent mode (no admin
    /// account exists anywhere), the lone medic always can, and a special account can only through
    /// the medic who created their own account. In clinic mode, a medic or special account can only
    /// through an explicit <see cref="PatientAccessGrant"/> for that exact
    /// (patient, grantee) pair - there is no automatic case for anyone, including whoever
    /// registered the patient or any medic at all.
    /// </summary>
    Task<bool> HasAccessAsync(Guid actingUserId, Role actingUserRole, Guid patientId, CancellationToken cancellationToken);
}
