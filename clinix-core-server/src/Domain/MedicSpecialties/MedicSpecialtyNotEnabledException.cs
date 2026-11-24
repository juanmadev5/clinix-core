namespace ClinixCore.Domain.MedicSpecialties;

/// <summary>
/// Thrown when a médico referenced by an appointment-related request doesn't have the requested
/// specialty enabled - distinct from <see cref="UnknownSpecialtyException"/>, which is about a
/// specialty id that doesn't exist in the institution's own catalog at all.
/// </summary>
public sealed class MedicSpecialtyNotEnabledException() : Exception("This médico does not have the requested specialty enabled.");
