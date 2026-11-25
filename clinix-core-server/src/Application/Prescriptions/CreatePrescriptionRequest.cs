namespace ClinixCore.Application.Prescriptions;

public sealed record CreatePrescriptionRequest(string Medication, string Dosage, string DurationDescription, Guid? AppointmentId);
