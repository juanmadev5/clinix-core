using FluentValidation;

namespace ClinixCore.Application.PatientMedicalBackground;

public sealed class CreatePatientMedicalBackgroundEntryRequestValidator : AbstractValidator<CreatePatientMedicalBackgroundEntryRequest>
{
    // Longer than Prescription's 200-character structured fields (a drug name, a dosage
    // instruction) since an allergy/history fact can reasonably need a bit more descriptive room
    // (e.g. "Penicillin allergy - anaphylactic reaction, diagnosed 2019"), but still far short of a
    // consultation note's 10,000-character free-text narrative - this is a short, persistent fact,
    // not clinical prose.
    public const int MaximumDescriptionLength = 500;

    public CreatePatientMedicalBackgroundEntryRequestValidator()
    {
        RuleFor(request => request.Type).IsInEnum();

        // NotEmpty already rejects a null/empty/whitespace-only string, covering "non-empty after
        // trim" without a separate Must clause for that part.
        RuleFor(request => request.Description)
            .NotEmpty()
            .Must(description => description.Trim().Length <= MaximumDescriptionLength)
            .WithMessage($"'Description' must be {MaximumDescriptionLength} characters or fewer.");
    }
}
