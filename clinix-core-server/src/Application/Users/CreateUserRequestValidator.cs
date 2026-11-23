using FluentValidation;

namespace ClinixCore.Application.Users;

public sealed class CreateUserRequestValidator : AbstractValidator<CreateUserRequest>
{
    public const int MinimumPasswordLength = 8;

    // BCrypt silently truncates input beyond 72 bytes, so rejecting a longer password up front
    // avoids hashing work that would provide no extra entropy.
    public const int MaximumPasswordLength = 72;

    public CreateUserRequestValidator()
    {
        RuleFor(request => request.Email).NotEmpty().EmailAddress();
        RuleFor(request => request.Password).NotEmpty().MinimumLength(MinimumPasswordLength).MaximumLength(MaximumPasswordLength);
        RuleFor(request => request.Role).IsInEnum();
    }
}
