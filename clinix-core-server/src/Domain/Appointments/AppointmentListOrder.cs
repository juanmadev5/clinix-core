namespace ClinixCore.Domain.Appointments;

/// <summary>
/// How a page of listed appointments is ordered. Chosen by AppointmentService from the caller's
/// own filters, never supplied directly by the caller.
/// </summary>
public enum AppointmentListOrder
{
    /// <summary>
    /// Newest booking first - what a caller with no date range wants: the latest activity.
    /// </summary>
    MostRecentlyCreatedFirst,

    /// <summary>
    /// By date, then start time, earliest first - a daily/weekly agenda read top to bottom.
    /// </summary>
    EarliestScheduledFirst
}
