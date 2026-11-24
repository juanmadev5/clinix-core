using System.Text.RegularExpressions;
using FluentValidation;

namespace ClinixCore.Application.Patients;

public sealed partial class CreatePatientRequestValidator : AbstractValidator<CreatePatientRequest>
{
    public const int MaximumFullNameLength = 200;
    public const int MaximumDocumentIdLength = 50;

    public CreatePatientRequestValidator()
    {
        // PatientService persists request.FullName.Trim(), so the length limit must be checked
        // against the trimmed value too - otherwise a name that's only too long because of
        // leading/trailing whitespace gets wrongly rejected.
        RuleFor(request => request.FullName)
            .NotEmpty()
            .Must(fullName => fullName.Trim().Length <= MaximumFullNameLength)
            .WithMessage($"'Full Name' must be {MaximumFullNameLength} characters or fewer.");

        // Same trim-then-length-check reasoning as FullName above - PatientService persists and
        // compares request.DocumentId.Trim(). No country-specific format is validated: this project
        // doesn't target one nationality's DNI/cédula/pasaporte format.
        RuleFor(request => request.DocumentId)
            .NotEmpty()
            .Must(documentId => documentId.Trim().Length <= MaximumDocumentIdLength)
            .WithMessage($"'Document Id' must be {MaximumDocumentIdLength} characters or fewer.");

        // Both NotNull and Must run regardless of whether the first already failed - FluentValidation's
        // default cascade mode keeps validating later rules in the same chain - so Must itself must
        // tolerate a null DateOfBirth rather than relying on NotNull having already rejected it.
        RuleFor(request => request.DateOfBirth)
            .NotNull()
            .Must(dateOfBirth => dateOfBirth is null || dateOfBirth.Value <= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("'Date Of Birth' must not be in the future.");

        // Loose sanity check, not a full international phone-format validator: digits with an
        // optional leading '+' and optional spaces/hyphens/parentheses as separators, 7-20
        // characters total. Good enough to reject obvious garbage without rejecting a real-looking
        // number from any particular country's dialing format.
        RuleFor(request => request.Phone)
            .Must(phone => PhonePattern().IsMatch(phone!))
            .When(request => !string.IsNullOrWhiteSpace(request.Phone))
            .WithMessage("'Phone' is not a recognized phone number format.");
    }

    [GeneratedRegex(@"^\+?[0-9 ()-]{7,20}$")]
    private static partial Regex PhonePattern();
}
