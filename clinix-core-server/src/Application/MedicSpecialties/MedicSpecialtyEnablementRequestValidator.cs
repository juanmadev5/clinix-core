using FluentValidation;

namespace ClinixCore.Application.MedicSpecialties;

public sealed class MedicSpecialtyEnablementRequestValidator : AbstractValidator<MedicSpecialtyEnablementRequest>
{
    // Lower bound excludes anything shorter than a trivial check-in; upper bound excludes a block
    // that would consume most of a working day, while still covering lengthy specialized
    // consultations - a deliberately generous range, not a business-mandated one.
    public const int MinimumConsultationDurationMinutes = 5;
    public const int MaximumConsultationDurationMinutes = 240;

    public MedicSpecialtyEnablementRequestValidator()
    {
        RuleFor(enablement => enablement.ConsultationDurationMinutes)
            .InclusiveBetween(MinimumConsultationDurationMinutes, MaximumConsultationDurationMinutes);
    }
}
