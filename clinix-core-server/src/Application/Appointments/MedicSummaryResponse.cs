namespace ClinixCore.Application.Appointments;

/// <summary>
/// A médico's identifying info as shown when listing médicos available for a specialty before
/// booking.
/// </summary>
public sealed record MedicSummaryResponse(Guid MedicId, string FirstName, string LastName);
