using ClinixCore.Domain.Appointments;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Turns appointments into <see cref="AppointmentResponse"/>s with the patient's, médico's, and
/// specialty's names resolved - one batched lookup per kind of name for the whole set, never one
/// query per appointment. See <see cref="AppointmentResponseBuilder"/>.
/// </summary>
public interface IAppointmentResponseBuilder
{
    /// <summary>
    /// Returns one <see cref="AppointmentResponse"/> per entry of <paramref name="appointments"/>,
    /// in the same order.
    /// </summary>
    Task<IReadOnlyList<AppointmentResponse>> BuildAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken);
}
