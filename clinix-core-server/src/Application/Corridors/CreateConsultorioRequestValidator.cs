using FluentValidation;

namespace ClinixCore.Application.Corridors;

public sealed class CreateConsultorioRequestValidator : AbstractValidator<CreateConsultorioRequest>
{
    public CreateConsultorioRequestValidator()
    {
        RuleFor(request => request.Number).GreaterThan(0);
    }
}
