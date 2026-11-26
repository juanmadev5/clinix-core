namespace ClinixCore.Domain.Appointments;

/// <summary>
/// A booked turno: a patient assigned to one of a médico's calculated slots for one of that
/// médico's enabled specialties. StartTime/EndTime snapshot the specialty's consultation duration
/// as it was at booking time - a médico's configured duration can change later, and an
/// already-booked appointment must never silently shift as a result.
/// </summary>
public sealed class Appointment
{
    public Appointment(
        Guid id,
        Guid patientId,
        Guid medicId,
        Guid specialtyId,
        DateOnly date,
        TimeOnly startTime,
        TimeOnly endTime,
        AppointmentStatus status,
        Guid createdBy,
        DateTimeOffset createdAt)
    {
        Id = id;
        PatientId = patientId;
        MedicId = medicId;
        SpecialtyId = specialtyId;
        Date = date;
        StartTime = startTime;
        EndTime = endTime;
        Status = status;
        CreatedBy = createdBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid PatientId { get; }

    public Guid MedicId { get; }

    public Guid SpecialtyId { get; }

    public DateOnly Date { get; private set; }

    public TimeOnly StartTime { get; private set; }

    public TimeOnly EndTime { get; private set; }

    public AppointmentStatus Status { get; private set; }

    public Guid CreatedBy { get; }

    public DateTimeOffset CreatedAt { get; }

    /// <summary>
    /// Marks this appointment cancelled. The "already cancelled" business rule is enforced by the
    /// caller (AppointmentService) before this is ever invoked, not by this method itself.
    /// </summary>
    public void Cancel() => Status = AppointmentStatus.Cancelled;

    /// <summary>
    /// Moves this appointment to a new date/time, snapshotting the new end time the same way
    /// booking does. Does not itself re-validate the new slot - the caller (AppointmentService)
    /// re-runs the full slot/overlap validation before calling this.
    /// </summary>
    public void Reschedule(DateOnly date, TimeOnly startTime, TimeOnly endTime)
    {
        Date = date;
        StartTime = startTime;
        EndTime = endTime;
    }

    /// <summary>
    /// Marks this appointment as the one the médico is now attending. The "already has an
    /// in-progress appointment" and "nothing left to call" business rules are enforced by the
    /// caller (AppointmentService) before this is ever invoked, not by this method itself.
    /// </summary>
    public void StartConsultation() => Status = AppointmentStatus.InProgress;

    /// <summary>
    /// Marks this appointment's consultation finished. The "must currently be in progress"
    /// business rule is enforced by the caller (AppointmentService) before this is ever invoked,
    /// not by this method itself.
    /// </summary>
    public void CompleteConsultation() => Status = AppointmentStatus.Completed;
}
