namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Criteria for listing appointments - every field optional, narrowing the result as each is
/// supplied. The role-scoped visibility rule (which acting role may even supply which MedicId) is
/// resolved by AppointmentService before this reaches the repository; by the time it's built, it
/// already reflects what the acting user is actually allowed to see.
/// </summary>
public sealed record AppointmentListFilter(Guid? MedicId, DateOnly? From, DateOnly? To);
