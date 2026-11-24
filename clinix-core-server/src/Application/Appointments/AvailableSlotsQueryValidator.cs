using FluentValidation;

namespace ClinixCore.Application.Appointments;

public sealed class AvailableSlotsQueryValidator : AbstractValidator<AvailableSlotsQuery>
{
    public AvailableSlotsQueryValidator()
    {
        RuleFor(query => query.Date)
            .GreaterThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("'Date' must not be in the past.");
    }
}
