using FluentValidation;

namespace ClinixCore.Application.Corridors;

public sealed class CreateConsultingRoomRequestValidator : AbstractValidator<CreateConsultingRoomRequest>
{
    public CreateConsultingRoomRequestValidator()
    {
        RuleFor(request => request.Number).GreaterThan(0);
    }
}
