namespace ClinixCore.Domain.MedicSpecialties;

/// <summary>
/// One specialty a médico has enabled, together with that médico's own average consultation
/// duration for it - later divided into a schedule block's duration to compute available
/// appointment slots (not yet built).
/// </summary>
public sealed class MedicSpecialty
{
    public MedicSpecialty(Guid id, Guid medicId, Guid specialtyId, int consultationDurationMinutes)
    {
        Id = id;
        MedicId = medicId;
        SpecialtyId = specialtyId;
        ConsultationDurationMinutes = consultationDurationMinutes;
    }

    public Guid Id { get; }

    public Guid MedicId { get; }

    public Guid SpecialtyId { get; }

    public int ConsultationDurationMinutes { get; }
}
