using ClinixCore.Application.Pagination;

namespace ClinixCore.Application.Appointments;

public sealed record AppointmentListResponse(
    IReadOnlyList<AppointmentResponse> Items,
    int Page,
    int PageSize,
    int TotalCount,
    bool CanManageAppointments) : PagedResponse<AppointmentResponse>(Items, Page, PageSize, TotalCount);
