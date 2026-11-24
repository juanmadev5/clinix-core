namespace ClinixCore.Domain.Patients;

/// <summary>
/// Normalizes a patient's document id (DNI/cédula/pasaporte - free text, no country-specific
/// format validated) to this project's canonical, case-insensitive comparison form. Mirrors
/// ClinixCore.Domain.Specialties.SpecialtyNameNormalizer: every write (registration) and read
/// (duplicate check) goes through this before comparing, so the same document id can never be
/// registered twice merely because it was transcribed with different casing by different reception
/// staff. Like Specialty's Name, the patient's own DocumentId keeps the casing it was entered with
/// for display/legal-record purposes; only the comparison form produced here is normalized.
/// </summary>
public static class PatientDocumentIdNormalizer
{
    public static string Normalize(string documentId) => documentId.Trim().ToLowerInvariant();
}
