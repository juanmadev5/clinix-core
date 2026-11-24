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

    Task<PagedResponse<TimeOnly>> GetAvailableSlotsAsync(
        Guid medicId,
        Guid specialtyId,
        DateOnly date,
        int page,
        int pageSize,
        CancellationToken cancellationToken);
}
