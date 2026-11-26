using ClinixCore.Domain.Appointments;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Shared shape for an appointment returned to a caller - used for the appointment just
/// booked/cancelled/rescheduled/called/completed and for each item of the paginated list.
/// </summary>
public sealed record AppointmentResponse(
    Guid AppointmentId,
    Guid PatientId,
    Guid MedicId,
    Guid SpecialtyId,
    DateOnly Date,
    TimeOnly StartTime,
    TimeOnly EndTime,
    AppointmentStatus Status);
