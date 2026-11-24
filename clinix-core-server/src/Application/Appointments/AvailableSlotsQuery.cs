namespace ClinixCore.Application.Appointments;

public sealed record AvailableSlotsQuery(Guid SpecialtyId, DateOnly Date);
