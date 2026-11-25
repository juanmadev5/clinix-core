namespace ClinixCore.Domain.PatientMedicalBackground;

/// <summary>
/// A persistent allergy/history fact recorded against a patient's historia clínica - unlike
/// <see cref="ClinixCore.Domain.ConsultationNotes.ConsultationNote"/> or
/// <see cref="ClinixCore.Domain.Prescriptions.Prescription"/>, this is never tied to a particular
/// consultation/turno; it's a standing fact about the patient themselves. Never hard-deleted once
/// recorded - a wrong or resolved entry is deactivated (<see cref="Deactivate"/>), mirroring the
/// same precedent <see cref="ClinixCore.Domain.Users.User"/> already settled, so the clinical audit
/// trail always shows what was once on record, not just what's current.
/// </summary>
public sealed class PatientMedicalBackgroundEntry
{
    public PatientMedicalBackgroundEntry(
        Guid id,
        Guid patientId,
        PatientMedicalBackgroundEntryType type,
        string description,
        Guid authorId,
        DateTimeOffset createdAt,
        bool isActive = true)
    {
        Id = id;
        PatientId = patientId;
        Type = type;
        Description = description;
        AuthorId = authorId;
        CreatedAt = createdAt;
        IsActive = isActive;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public PatientMedicalBackgroundEntryType Type { get; }

    public string Description { get; }

    public Guid AuthorId { get; }

    public DateTimeOffset CreatedAt { get; }

    public bool IsActive { get; private set; }

    /// <summary>
    /// Marks this entry inactive - e.g. a wrong or since-resolved allergy/history fact. The
    /// caller (PatientMedicalBackgroundService) enforces the "already inactive" rule before this is
    /// ever invoked, not this method itself.
    /// </summary>
    public void Deactivate() => IsActive = false;
}
