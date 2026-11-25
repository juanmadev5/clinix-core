namespace ClinixCore.Domain.Prescriptions;

/// <summary>
/// A single medication prescribed to a patient, recorded against their historia clínica over
/// time, across different consultations. One record always represents exactly one medication -
/// a visit where several drugs are prescribed produces several <see cref="Prescription"/> records,
/// never a single record bundling them. Append-only by design - there is deliberately no way to
/// edit or delete one once created; a correction is a new prescription, not an edit of history,
/// mirroring how a real clinical record stays immutable for legal/audit integrity.
/// <see cref="AppointmentId"/> optionally ties the prescription to the turno it was written
/// during, but is never required - a retroactive prescription, or one written outside the formal
/// slot system entirely, is equally valid.
/// </summary>
public sealed class Prescription
{
    public Prescription(
        Guid id,
        Guid patientId,
        Guid? appointmentId,
        Guid authorId,
        string medication,
        string dosage,
        string durationDescription,
        DateTimeOffset createdAt)
    {
        Id = id;
        PatientId = patientId;
        AppointmentId = appointmentId;
        AuthorId = authorId;
        Medication = medication;
        Dosage = dosage;
        DurationDescription = durationDescription;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public Guid? AppointmentId { get; }

    public Guid AuthorId { get; }

    public string Medication { get; }

    public string Dosage { get; }

    public string DurationDescription { get; }

    public DateTimeOffset CreatedAt { get; }
}
