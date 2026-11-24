using FluentValidation;

namespace ClinixCore.Application.Appointments;

public sealed class CreateAppointmentRequestValidator : AbstractValidator<CreateAppointmentRequest>
{
    public CreateAppointmentRequestValidator()
    {
        AppointmentRequestValidationRules.ApplyDateAndStartTimeRules(this, request => request.Date, request => request.StartTime);
    }
}
