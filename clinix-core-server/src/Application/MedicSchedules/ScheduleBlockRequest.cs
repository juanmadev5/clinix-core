namespace ClinixCore.Application.MedicSchedules;

public sealed record ScheduleBlockRequest(DayOfWeek DayOfWeek, TimeOnly StartTime, TimeOnly EndTime);
