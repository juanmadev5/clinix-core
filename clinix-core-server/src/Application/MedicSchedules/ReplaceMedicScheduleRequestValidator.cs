using FluentValidation;

namespace ClinixCore.Application.MedicSchedules;

public sealed class ReplaceMedicScheduleRequestValidator : AbstractValidator<ReplaceMedicScheduleRequest>
{
    public ReplaceMedicScheduleRequestValidator()
    {
        RuleForEach(request => request.Blocks).SetValidator(new ScheduleBlockRequestValidator());
    }
}
