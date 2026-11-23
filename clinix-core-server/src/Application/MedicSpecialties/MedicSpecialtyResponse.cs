namespace ClinixCore.Application.MedicSpecialties;

public sealed record MedicSpecialtyResponse(Guid SpecialtyId, string SpecialtyName, int ConsultationDurationMinutes);
