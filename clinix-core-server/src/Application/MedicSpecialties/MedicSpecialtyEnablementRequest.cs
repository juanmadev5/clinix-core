namespace ClinixCore.Application.MedicSpecialties;

public sealed record MedicSpecialtyEnablementRequest(Guid SpecialtyId, int ConsultationDurationMinutes);
