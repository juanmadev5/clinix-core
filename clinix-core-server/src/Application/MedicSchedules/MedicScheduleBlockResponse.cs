namespace ClinixCore.Application.MedicSchedules;

public sealed record MedicScheduleBlockResponse(Guid BlockId, DayOfWeek DayOfWeek, TimeOnly StartTime, TimeOnly EndTime);
