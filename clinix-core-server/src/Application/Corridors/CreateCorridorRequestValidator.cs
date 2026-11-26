using FluentValidation;

namespace ClinixCore.Application.Corridors;

public sealed class CreateCorridorRequestValidator : AbstractValidator<CreateCorridorRequest>
{
    public const int MaximumNameLength = 100;

    public CreateCorridorRequestValidator()
    {
        // CorridorService persists request.Name.Trim(), so the length limit must be checked
        // against the trimmed value too - otherwise a name that's only too long because of
        // leading/trailing whitespace gets wrongly rejected.
        RuleFor(request => request.Name)
            .NotEmpty()
            .Must(name => name.Trim().Length <= MaximumNameLength)
            .WithMessage($"'Name' must be {MaximumNameLength} characters or fewer.");
    }
}
