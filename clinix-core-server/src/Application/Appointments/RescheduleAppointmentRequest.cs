namespace ClinixCore.Application.Appointments;

public sealed record RescheduleAppointmentRequest(DateOnly? Date, TimeOnly? StartTime);
