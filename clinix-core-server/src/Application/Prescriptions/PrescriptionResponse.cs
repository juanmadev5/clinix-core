namespace ClinixCore.Application.Prescriptions;

/// <summary>
/// Shared shape for a prescription returned to a caller - used both for the prescription just
/// created and for each item of the paginated list.
/// </summary>
public sealed record PrescriptionResponse(
    Guid PrescriptionId,
    Guid PatientId,
    Guid? AppointmentId,
    Guid AuthorId,
    string Medication,
    string Dosage,
    string DurationDescription,
    DateTimeOffset CreatedAt);
