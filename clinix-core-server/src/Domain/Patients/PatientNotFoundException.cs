namespace ClinixCore.Domain.Patients;

/// <summary>
/// Thrown when a patient id referenced by another feature (e.g. appointment booking) doesn't
/// resolve to an existing patient.
/// </summary>
public sealed class PatientNotFoundException() : Exception("The requested patient does not exist.");
