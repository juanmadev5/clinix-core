using FluentValidation;

namespace ClinixCore.Application.Appointments;

public sealed class RescheduleAppointmentRequestValidator : AbstractValidator<RescheduleAppointmentRequest>
{
    public RescheduleAppointmentRequestValidator()
    {
        AppointmentRequestValidationRules.ApplyDateAndStartTimeRules(this, request => request.Date, request => request.StartTime);
    }
}
