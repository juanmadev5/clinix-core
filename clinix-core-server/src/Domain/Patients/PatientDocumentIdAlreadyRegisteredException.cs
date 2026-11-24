namespace ClinixCore.Domain.Patients;

/// <summary>
/// Thrown when a new patient's document id already belongs to an existing patient, compared
/// case-insensitively (see <see cref="PatientDocumentIdNormalizer"/>).
/// </summary>
public sealed class PatientDocumentIdAlreadyRegisteredException() : Exception("A patient with this document id is already registered.");
