using FluentValidation;

namespace ClinixCore.Application.Medics;

public sealed class AssignConsultingRoomNumberRequestValidator : AbstractValidator<AssignConsultingRoomNumberRequest>
{
    public AssignConsultingRoomNumberRequestValidator()
    {
        RuleFor(request => request.ConsultingRoomNumber)
            .GreaterThan(0)
            .When(request => request.ConsultingRoomNumber.HasValue);
    }
}
