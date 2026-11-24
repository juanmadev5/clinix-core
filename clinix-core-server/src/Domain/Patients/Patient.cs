namespace ClinixCore.Domain.Patients;

/// <summary>
/// Basic patient identification - full name, date of birth, and an optional contact phone. This
/// is not the patient's historia clínica (diagnoses, prescriptions, allergies, attachments) - that
/// is a separate, later feature; registering one here is only the prerequisite every turno attaches
/// to (see docs/PROJECT.md §4).
/// </summary>
public sealed class Patient
{
    public Patient(Guid id, string fullName, DateOnly dateOfBirth, string? phone, Guid createdBy, DateTimeOffset createdAt)
    {
        Id = id;
        FullName = fullName;
        DateOfBirth = dateOfBirth;
        Phone = phone;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public string FullName { get; }

    public DateOnly DateOfBirth { get; }

    public string? Phone { get; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }
}
