namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Persistence port for <see cref="Appointment"/>.
/// </summary>
public interface IAppointmentRepository
{
    /// <summary>
    /// Persists a new <see cref="Appointment"/>. The caller already assigned its id - see
    /// <see cref="Appointment"/>. Throws <see cref="AppointmentSlotUnavailableException"/> if two
    /// concurrent bookings raced for the exact same médico/date/start-time slot and this one lost
    /// at the database level, even though the caller's own pre-check already passed.
    /// </summary>
    Task AddAsync(Appointment appointment, CancellationToken cancellationToken);

    /// <summary>
    /// Finds an appointment by id, or null if none exists.
    /// </summary>
    Task<Appointment?> FindByIdAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Returns every non-cancelled appointment for one médico on one date - the set that both
    /// slot-calculation (to exclude already-booked start times) and booking/rescheduling (to
    /// re-check for an overlap) need.
    /// </summary>
    Task<IReadOnlyList<Appointment>> ListActiveByMedicAndDateAsync(Guid medicId, DateOnly date, CancellationToken cancellationToken);

    /// <summary>
    /// Returns one page of appointments matching <paramref name="filter"/>, in the filter's own
    /// <see cref="AppointmentListFilter.Order"/>.
    /// </summary>
    Task<IReadOnlyList<Appointment>> ListAsync(AppointmentListFilter filter, int page, int pageSize, CancellationToken cancellationToken);

    /// <summary>
    /// Total number of appointments matching <paramref name="filter"/>, backing the paginated
    /// list's total-count/total-pages.
    /// </summary>
    Task<int> CountAsync(AppointmentListFilter filter, CancellationToken cancellationToken);

    /// <summary>
    /// Persists changes to a previously-fetched (via <see cref="FindByIdAsync"/>, same unit of
    /// work) <see cref="Appointment"/> - backs cancel, reschedule, call-next, and complete. Throws
    /// <see cref="AppointmentSlotUnavailableException"/> on the same database-level race a
    /// reschedule can hit as <see cref="AddAsync"/>, or <see cref="MedicAlreadyAttendingException"/>
    /// if two concurrent call-next requests for the same médico raced past the caller's own
    /// pre-check and this one lost at the database level.
    /// </summary>
    Task UpdateAsync(Appointment appointment, CancellationToken cancellationToken);

    /// <summary>
    /// Finds the médico's current <see cref="AppointmentStatus.InProgress"/> appointment, or null
    /// if they aren't attending anyone right now - a médico has at most one at a time.
    /// </summary>
    Task<Appointment?> FindInProgressByMedicAsync(Guid medicId, CancellationToken cancellationToken);

    /// <summary>
    /// Returns a médico's remaining <see cref="AppointmentStatus.Scheduled"/> appointments for one
    /// date, ordered by start time - the strict turno order the waiting-room queue (and call-next's
    /// own "who's next" pick) must follow, never arrival order or a médico's manual choice.
    /// </summary>
    Task<IReadOnlyList<Appointment>> ListScheduledForTodayByMedicAsync(Guid medicId, DateOnly date, CancellationToken cancellationToken);
}
