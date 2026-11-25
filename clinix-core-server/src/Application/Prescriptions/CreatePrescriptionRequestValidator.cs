using FluentValidation;

namespace ClinixCore.Application.Prescriptions;

public sealed class CreatePrescriptionRequestValidator : AbstractValidator<CreatePrescriptionRequest>
{
    // Unlike a consultation note's free-text narrative, these are short structured-ish fields (a
    // drug name, a dosage instruction, a duration phrase) - 200 characters comfortably fits any
    // realistic value for each while still bounding the request body.
    public const int MaximumFieldLength = 200;

    public CreatePrescriptionRequestValidator()
    {
        // NotEmpty already rejects a null/empty/whitespace-only string, covering "non-empty after
        // trim" without a separate Must clause for that part.
        RuleFor(request => request.Medication)
            .NotEmpty()
            .Must(medication => medication.Trim().Length <= MaximumFieldLength)
            .WithMessage($"'Medication' must be {MaximumFieldLength} characters or fewer.");

        RuleFor(request => request.Dosage)
            .NotEmpty()
            .Must(dosage => dosage.Trim().Length <= MaximumFieldLength)
            .WithMessage($"'Dosage' must be {MaximumFieldLength} characters or fewer.");

        RuleFor(request => request.DurationDescription)
            .NotEmpty()
            .Must(durationDescription => durationDescription.Trim().Length <= MaximumFieldLength)
            .WithMessage($"'DurationDescription' must be {MaximumFieldLength} characters or fewer.");
    }
}
