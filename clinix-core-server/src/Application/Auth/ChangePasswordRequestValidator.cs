using ClinixCore.Application.Users;
using FluentValidation;

namespace ClinixCore.Application.Auth;

/// <summary>
/// Reuses account creation's own password length bounds (<see cref="CreateUserRequestValidator"/>)
/// rather than duplicating them as separate magic numbers.
/// </summary>
public sealed class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequest>
{
    public ChangePasswordRequestValidator()
    {
        RuleFor(request => request.CurrentPassword).NotEmpty();

        RuleFor(request => request.NewPassword)
            .NotEmpty()
            .MinimumLength(CreateUserRequestValidator.MinimumPasswordLength)
            .MaximumLength(CreateUserRequestValidator.MaximumPasswordLength)
            .NotEqual(request => request.CurrentPassword)
            .WithMessage("'New Password' must be different from the current password.");
    }
}
