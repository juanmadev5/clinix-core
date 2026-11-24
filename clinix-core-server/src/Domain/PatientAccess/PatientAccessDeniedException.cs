namespace ClinixCore.Domain.PatientAccess;

/// <summary>
/// Thrown when <see cref="IPatientAccessGuard.HasAccessAsync"/> denies the acting user access to
/// a patient's historia clínica. The one exception every clinical-data feature (diagnósticos,
/// recetas, alergias, adjuntos) throws after a denied guard check - not specific to any single
/// feature's own data.
/// </summary>
public sealed class PatientAccessDeniedException()
    : Exception("The acting user does not have access to this patient's historia clínica.");
