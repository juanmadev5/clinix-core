using ClinixCore.Domain.Appointments;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Raw filter criteria as requested by the caller, before AppointmentService applies the
/// role-scoped visibility rule (a Medic/Special-supplied MedicId is overridden, not merely
/// checked, since each may only ever see their own médico's appointments).
/// </summary>
public sealed record AppointmentListRequest(
    Guid? MedicId,
    Guid? PatientId,
    AppointmentStatus? Status,
    DateOnly? From,
    DateOnly? To);
