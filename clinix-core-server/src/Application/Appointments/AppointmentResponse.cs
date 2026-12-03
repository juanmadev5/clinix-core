using ClinixCore.Domain.Appointments;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Shared shape for an appointment returned to a caller - used for the appointment just
/// booked/cancelled/rescheduled/called/completed and for each item of the paginated list. The
/// patient's, médico's, and specialty's display names ride alongside their ids so a caller never
/// needs a follow-up lookup per row just to show who/what an appointment is for.
/// </summary>
public sealed record AppointmentResponse(
    Guid AppointmentId,
    Guid PatientId,
    string PatientFullName,
    Guid MedicId,
    string MedicFirstName,
    string MedicLastName,
    Guid SpecialtyId,
    string SpecialtyName,
    DateOnly Date,
    TimeOnly StartTime,
    TimeOnly EndTime,
    AppointmentStatus Status);
