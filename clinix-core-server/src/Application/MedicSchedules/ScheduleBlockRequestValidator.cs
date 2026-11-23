using FluentValidation;

namespace ClinixCore.Application.MedicSchedules;

public sealed class ScheduleBlockRequestValidator : AbstractValidator<ScheduleBlockRequest>
{
    public ScheduleBlockRequestValidator()
    {
        RuleFor(block => block.StartTime)
            .LessThan(block => block.EndTime)
            .WithMessage("'Start Time' must be before 'End Time'.");
    }
}
