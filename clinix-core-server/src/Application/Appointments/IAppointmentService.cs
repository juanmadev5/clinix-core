using ClinixCore.Application.Pagination;
using ClinixCore.Domain;

namespace ClinixCore.Application.Appointments;

public interface IAppointmentService
{
    Task<AppointmentResponse> CreateAppointmentAsync(
        CreateAppointmentRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<PagedResponse<AppointmentResponse>> ListAppointmentsAsync(
        AppointmentListRequest request,
        Guid actingUserId,
        Role actingUserRole,
        int page,
        int pageSize,
        CancellationToken cancellationToken);

    Task<AppointmentResponse> CancelAppointmentAsync(
        Guid appointmentId,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<AppointmentResponse> RescheduleAppointmentAsync(
        Guid appointmentId,
        RescheduleAppointmentRequest request,
        Guid actingUserId,
        Role actingUserRole,
        CancellationToken cancellationToken);

    Task<PagedResponse<MedicSummaryResponse>> ListMedicsBySpecialtyAsync(Guid specialtyId, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Calls the médico's own next waiting patient in, strictly following turno order (earliest
    /// <see cref="ClinixCore.Domain.Appointments.Appointment.StartTime"/> first) - never arrival
    /// order or a manual pick. <paramref name="medicId"/> must equal <paramref name="actingUserId"/>;
    /// a médico can only ever call for their own queue.
    /// </summary>
    Task<AppointmentResponse> CallNextPatientAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    /// <summary>
    /// Marks the médico's current, in-progress appointment as completed. The acting médico must be
    /// the médico on the appointment.
    /// </summary>
    Task<AppointmentResponse> CompleteAppointmentAsync(Guid appointmentId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    Task<PagedResponse<TimeOnly>> GetAvailableSlotsAsync(
        Guid medicId,
        Guid specialtyId,
        DateOnly date,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
