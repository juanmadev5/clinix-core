using ClinixCore.Domain.MedicSchedules;

namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Pure calculation of a médico's available appointment slots for one day: each of the médico's
/// schedule blocks for that day is sliced into consecutive, duration-sized start times from the
/// block's own start time - a partial leftover at a block's end that doesn't fit a full duration is
/// never offered as a slot - and any slot that overlaps an already-booked slot is excluded. No
/// framework dependency: given the same blocks/duration/booked slots, this always returns the same
/// result, so it needs nothing spun up to unit-test.
/// </summary>
public static class AppointmentSlotCalculator
{
    public static IReadOnlyList<TimeOnly> CalculateAvailableSlots(
        IReadOnlyList<MedicScheduleBlock> scheduleBlocksForDay,
        int consultationDurationMinutes,
        IReadOnlyList<(TimeOnly StartTime, TimeOnly EndTime)> bookedSlots)
    {
        var candidateSlots = scheduleBlocksForDay.SelectMany(block => SliceIntoSlots(block, consultationDurationMinutes));

        return candidateSlots
            .Where(slotStartTime => !OverlapsAnyBookedSlot(slotStartTime, consultationDurationMinutes, bookedSlots))
            .OrderBy(slotStartTime => slotStartTime)
            .ToList();
    }

    private static IEnumerable<TimeOnly> SliceIntoSlots(MedicScheduleBlock block, int consultationDurationMinutes)
    {
        var blockStartMinutes = (int)block.StartTime.ToTimeSpan().TotalMinutes;
        var blockEndMinutes = (int)block.EndTime.ToTimeSpan().TotalMinutes;

        for (var slotStartMinutes = blockStartMinutes;
             slotStartMinutes + consultationDurationMinutes <= blockEndMinutes;
             slotStartMinutes += consultationDurationMinutes)
        {
            yield return TimeOnly.FromTimeSpan(TimeSpan.FromMinutes(slotStartMinutes));
        }
    }

    private static bool OverlapsAnyBookedSlot(
        TimeOnly slotStartTime,
        int consultationDurationMinutes,
        IReadOnlyList<(TimeOnly StartTime, TimeOnly EndTime)> bookedSlots)
    {
        var slotEndTime = TimeOnly.FromTimeSpan(slotStartTime.ToTimeSpan() + TimeSpan.FromMinutes(consultationDurationMinutes));

        return bookedSlots.Any(bookedSlot => slotStartTime < bookedSlot.EndTime && bookedSlot.StartTime < slotEndTime);
    }
}
