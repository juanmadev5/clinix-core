using FluentValidation;

namespace ClinixCore.Application.Medics;

public sealed class AssignConsultorioNumberRequestValidator : AbstractValidator<AssignConsultorioNumberRequest>
{
    public AssignConsultorioNumberRequestValidator()
    {
        RuleFor(request => request.ConsultorioNumber)
            .GreaterThan(0)
            .When(request => request.ConsultorioNumber.HasValue);
    }
}
