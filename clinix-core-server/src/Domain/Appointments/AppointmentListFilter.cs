namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Criteria for listing appointments - every filter field optional, narrowing the result as each
/// is supplied, plus the <see cref="Order"/> the page comes back in. The role-scoped visibility
/// rule (which acting role may even supply which MedicId) is resolved by AppointmentService before
/// this reaches the repository; by the time it's built, it already reflects what the acting user
/// is actually allowed to see.
/// </summary>
public sealed record AppointmentListFilter(
    Guid? MedicId,
    Guid? PatientId,
    AppointmentStatus? Status,
    DateOnly? From,
    DateOnly? To,
    AppointmentListOrder Order);
