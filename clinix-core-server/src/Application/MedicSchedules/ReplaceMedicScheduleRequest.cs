namespace ClinixCore.Application.MedicSchedules;

public sealed record ReplaceMedicScheduleRequest(IReadOnlyList<ScheduleBlockRequest> Blocks);
