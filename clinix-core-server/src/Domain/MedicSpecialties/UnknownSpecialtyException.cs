namespace ClinixCore.Domain.MedicSpecialties;

/// <summary>
/// Thrown when a médico-specialty-enablement request references a specialty id that doesn't
/// exist in the institution's own specialty list.
/// </summary>
public sealed class UnknownSpecialtyException() : Exception("One or more requested specialties do not exist.");
