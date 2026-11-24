using FluentValidation;

namespace ClinixCore.Application.ConsultationNotes;

public sealed class CreateConsultationNoteRequestValidator : AbstractValidator<CreateConsultationNoteRequest>
{
    // Clinical notes can legitimately run long (a full consultation narrative, a detailed
    // diagnosis) - generous headroom while still bounding a single request body's size.
    public const int MaximumContentLength = 10_000;

    public CreateConsultationNoteRequestValidator()
    {
        // NotEmpty already rejects a null/empty/whitespace-only string, covering "non-empty after
        // trim" without a separate Must clause for that part.
        RuleFor(request => request.Content)
            .NotEmpty()
            .Must(content => content.Trim().Length <= MaximumContentLength)
            .WithMessage($"'Content' must be {MaximumContentLength} characters or fewer.");
    }
}
