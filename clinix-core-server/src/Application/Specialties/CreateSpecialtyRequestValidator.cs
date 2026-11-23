using FluentValidation;

namespace ClinixCore.Application.Specialties;

public sealed class CreateSpecialtyRequestValidator : AbstractValidator<CreateSpecialtyRequest>
{
    public const int MaximumNameLength = 100;

    public CreateSpecialtyRequestValidator()
    {
        // SpecialtyService persists/compares request.Name.Trim(), so the length limit must be
        // checked against the trimmed value too - otherwise a name that's only too long because of
        // leading/trailing whitespace gets wrongly rejected.
        RuleFor(request => request.Name)
            .NotEmpty()
            .Must(name => name.Trim().Length <= MaximumNameLength)
            .WithMessage($"'Name' must be {MaximumNameLength} characters or fewer.");
    }
}
