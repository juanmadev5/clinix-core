using ClinixCore.Domain.Appointments;
using ClinixCore.Domain.MedicSchedules;

namespace ClinixCore.Domain.Tests.Appointments;

public sealed class AppointmentSlotCalculatorTests
{
    private static MedicScheduleBlock Block(string startTime, string endTime) =>
        new(Guid.NewGuid(), Guid.NewGuid(), DayOfWeek.Monday, TimeOnly.Parse(startTime), TimeOnly.Parse(endTime));

    private static TimeOnly Time(string time) => TimeOnly.Parse(time);

    [Fact]
    public void Given_NoScheduleBlocks_When_CalculateAvailableSlots_Then_ReturnsEmpty()
    {
        // Given
        var noBlocks = new List<MedicScheduleBlock>();

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(noBlocks, consultationDurationMinutes: 30, bookedSlots: []);

        // Then
        Assert.Empty(slots);
    }

    [Fact]
    public void Given_OneBlockThatSlicesEvenly_When_CalculateAvailableSlots_Then_ReturnsEverySlotInOrder()
    {
        // Given - 09:00-13:00 sliced into 30-minute slots: 09:00, 09:30, ..., 12:30 (8 slots).
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "13:00") };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots: []);

        // Then
        Assert.Equal(8, slots.Count);
        Assert.Equal(Time("09:00"), slots[0]);
        Assert.Equal(Time("12:30"), slots[^1]);
    }

    [Fact]
    public void Given_BlockLeavesAPartialLeftoverAtTheEnd_When_CalculateAvailableSlots_Then_TheLeftoverIsNotOffered()
    {
        // Given - 09:00-10:50 with a 30-minute duration: 09:00, 09:30, 10:00 fit; 10:30-10:50
        // is only 20 minutes, a partial leftover that doesn't fit a full duration.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "10:50") };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots: []);

        // Then
        Assert.Equal(3, slots.Count);
        Assert.DoesNotContain(Time("10:30"), slots);
    }

    [Fact]
    public void Given_BlockShorterThanOneDuration_When_CalculateAvailableSlots_Then_ReturnsEmpty()
    {
        // Given - a 20-minute block can't fit even one 30-minute consultation.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "09:20") };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots: []);

        // Then
        Assert.Empty(slots);
    }

    [Fact]
    public void Given_MultipleBlocksSameDay_When_CalculateAvailableSlots_Then_EachIsSlicedIndependentlyAndMerged()
    {
        // Given - a morning and an evening shift, each sliced on its own.
        var blocks = new List<MedicScheduleBlock>
        {
            Block("09:00", "11:00"),
            Block("15:00", "16:00")
        };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots: []);

        // Then
        Assert.Equal(6, slots.Count);
        Assert.Contains(Time("09:00"), slots);
        Assert.Contains(Time("10:30"), slots);
        Assert.Contains(Time("15:00"), slots);
        Assert.Contains(Time("15:30"), slots);
    }

    [Fact]
    public void Given_EveryCalculatedSlotIsBooked_When_CalculateAvailableSlots_Then_ReturnsEmpty()
    {
        // Given - the whole 09:00-10:00 block is already taken by two consecutive bookings.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "10:00") };
        var bookedSlots = new List<(TimeOnly StartTime, TimeOnly EndTime)>
        {
            (Time("09:00"), Time("09:30")),
            (Time("09:30"), Time("10:00"))
        };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots);

        // Then
        Assert.Empty(slots);
    }

    [Fact]
    public void Given_OneSlotIsBooked_When_CalculateAvailableSlots_Then_OnlyThatSlotIsExcluded()
    {
        // Given - 09:00-10:00 in two 30-minute slots, only the first already booked.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "10:00") };
        var bookedSlots = new List<(TimeOnly StartTime, TimeOnly EndTime)> { (Time("09:00"), Time("09:30")) };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots);

        // Then
        Assert.Single(slots);
        Assert.Equal(Time("09:30"), slots[0]);
    }

    [Fact]
    public void Given_BookedSlotPartiallyOverlapsACalculatedSlot_When_CalculateAvailableSlots_Then_TheOverlappingSlotIsExcluded()
    {
        // Given - the calculated 09:00-09:30 slot overlaps a 09:15-09:45 booking that doesn't
        // align to this grid (e.g. booked under a previously different duration), not just an
        // exact match.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "09:30") };
        var bookedSlots = new List<(TimeOnly StartTime, TimeOnly EndTime)> { (Time("09:15"), Time("09:45")) };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots);

        // Then
        Assert.Empty(slots);
    }

    [Fact]
    public void Given_BookedSlotIsBackToBackWithACalculatedSlot_When_CalculateAvailableSlots_Then_TheCalculatedSlotIsNotExcluded()
    {
        // Given - a booking ending exactly when a calculated slot starts is adjacent, not overlapping.
        var blocks = new List<MedicScheduleBlock> { Block("09:00", "10:00") };
        var bookedSlots = new List<(TimeOnly StartTime, TimeOnly EndTime)> { (Time("08:30"), Time("09:00")) };

        // When
        var slots = AppointmentSlotCalculator.CalculateAvailableSlots(blocks, consultationDurationMinutes: 30, bookedSlots);

        // Then
        Assert.Equal(2, slots.Count);
        Assert.Contains(Time("09:00"), slots);
    }
}
