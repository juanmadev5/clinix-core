using FluentValidation;

namespace ClinixCore.Application.Patients;

public sealed class PatientListQueryValidator : AbstractValidator<PatientListQuery>
{
    public const int MaximumSearchLength = 100;

    public PatientListQueryValidator()
    {
        // Checked against the trimmed value, since that's what PatientService actually searches
        // for - a term only over the limit because of surrounding whitespace is still valid.
        RuleFor(query => query.Search)
            .Must(search => search!.Trim().Length <= MaximumSearchLength)
            .When(query => query.Search is not null)
            .WithMessage($"'Search' must be {MaximumSearchLength} characters or fewer.");
    }
}
