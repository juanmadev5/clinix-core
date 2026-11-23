namespace ClinixCore.Domain.MedicSchedules;

/// <summary>
/// One weekly time block during which a médico attends patients, e.g. Monday 09:00-13:00. A
/// médico can have several blocks on the same day (e.g. a morning and an evening shift) - see
/// MedicScheduleService in Application/MedicSchedules for the full-replace semantics and the
/// same-day overlap rule enforced before any of these are persisted.
/// </summary>
public sealed class MedicScheduleBlock
{
    public MedicScheduleBlock(Guid id, Guid medicId, DayOfWeek dayOfWeek, TimeOnly startTime, TimeOnly endTime)
    {
        Id = id;
        MedicId = medicId;
        DayOfWeek = dayOfWeek;
        StartTime = startTime;
        EndTime = endTime;
    }

    public Guid Id { get; }

    public Guid MedicId { get; }

    public DayOfWeek DayOfWeek { get; }

    public TimeOnly StartTime { get; }

    public TimeOnly EndTime { get; }
}
