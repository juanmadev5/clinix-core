using FluentValidation;

namespace ClinixCore.Application.Auth;

public sealed class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    // BCrypt silently truncates input beyond 72 bytes, so rejecting a longer password up front
    // avoids hashing work that would provide no extra entropy.
    public const int MaximumPasswordLength = 72;

    public LoginRequestValidator()
    {
        RuleFor(request => request.Email).NotEmpty().EmailAddress();
        RuleFor(request => request.Password).NotEmpty().MaximumLength(MaximumPasswordLength);
    }
}
