using FluentValidation;

namespace ClinixCore.Application.Patients;

public sealed class PatientLookupRequestValidator : AbstractValidator<PatientLookupRequest>
{
    public PatientLookupRequestValidator()
    {
        // Same trim-then-length-check as CreatePatientRequestValidator's DocumentId rule, against
        // the same limit - PatientLookupService compares the trimmed, normalized value, so a
        // document id that only exceeds the limit because of surrounding whitespace is still valid.
        // Must tolerates null because FluentValidation keeps evaluating it even after NotEmpty
        // has already rejected a missing value.
        RuleFor(request => request.DocumentId)
            .NotEmpty()
            .Must(documentId => documentId is null || documentId.Trim().Length <= CreatePatientRequestValidator.MaximumDocumentIdLength)
            .WithMessage($"'Document Id' must be {CreatePatientRequestValidator.MaximumDocumentIdLength} characters or fewer.");
    }
}
