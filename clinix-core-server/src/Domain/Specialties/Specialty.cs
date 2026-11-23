namespace ClinixCore.Domain.Specialties;

/// <summary>
/// An institution-defined medical specialty. There's no global/fixed catalog - each institution
/// defines its own, created by whichever single role is allowed to under the current institution
/// mode - see SpecialtyService in Application/Specialties.
/// </summary>
public sealed class Specialty
{
    public Specialty(Guid id, string name, Guid createdBy, DateTimeOffset createdAt)
    {
        Id = id;
        Name = name;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public string Name { get; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }
}
