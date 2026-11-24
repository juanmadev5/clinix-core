namespace ClinixCore.Domain.Patients;

/// <summary>
/// Basic patient identification - full name, identity document id (DNI/cédula/pasaporte - free
/// text, since this project doesn't target one country's format), date of birth, and an optional
/// contact phone. This is not the patient's historia clínica (diagnoses, prescriptions, allergies,
/// attachments) - that is a separate, later feature; registering one here is only the prerequisite
/// every turno attaches to. DocumentId is required and unique - it is the
/// only reliable way to avoid registering the same person twice, and doubles as the legal
/// identifier prescriptions/insurance will need later.
/// </summary>
public sealed class Patient
{
    public Patient(
        Guid id,
        string fullName,
        string documentId,
        DateOnly dateOfBirth,
        string? phone,
        Guid createdBy,
        DateTimeOffset createdAt)
    {
        Id = id;
        FullName = fullName;
        DocumentId = documentId;
        DateOfBirth = dateOfBirth;
        Phone = phone;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public string FullName { get; }

    public string DocumentId { get; }

    public DateOnly DateOfBirth { get; }

    public string? Phone { get; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }
}
