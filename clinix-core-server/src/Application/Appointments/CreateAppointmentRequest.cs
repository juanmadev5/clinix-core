namespace ClinixCore.Application.Appointments;

public sealed record CreateAppointmentRequest(Guid PatientId, Guid MedicId, Guid SpecialtyId, DateOnly? Date, TimeOnly? StartTime);
