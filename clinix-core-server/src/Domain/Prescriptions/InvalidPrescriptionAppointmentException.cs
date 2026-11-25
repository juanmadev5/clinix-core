namespace ClinixCore.Domain.Prescriptions;

/// <summary>
/// Thrown when a prescription's optional AppointmentId doesn't resolve to an existing
/// appointment, or resolves to one that belongs to a different patient than the prescription
/// itself.
/// </summary>
public sealed class InvalidPrescriptionAppointmentException()
    : Exception("The referenced appointment does not exist or does not belong to this patient.");
