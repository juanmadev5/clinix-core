using System.Linq.Expressions;
using FluentValidation;

namespace ClinixCore.Application.Appointments;

/// <summary>
/// Date/StartTime validation shared by <see cref="CreateAppointmentRequestValidator"/> and
/// <see cref="RescheduleAppointmentRequestValidator"/> - both carry the exact same two fields with
/// the exact same rules. Both NotNull and Must run regardless of whether the first already failed -
/// FluentValidation's default cascade mode keeps validating later rules in the same chain - so Must
/// itself must tolerate a null Date rather than relying on NotNull having already rejected it.
/// </summary>
internal static class AppointmentRequestValidationRules
{
    public static void ApplyDateAndStartTimeRules<TRequest>(
        AbstractValidator<TRequest> validator,
        Expression<Func<TRequest, DateOnly?>> dateSelector,
        Expression<Func<TRequest, TimeOnly?>> startTimeSelector)
    {
        validator.RuleFor(dateSelector)
            .NotNull()
            .Must(date => date is null || date.Value >= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("'Date' must not be in the past.");

        validator.RuleFor(startTimeSelector).NotNull();
    }
}
