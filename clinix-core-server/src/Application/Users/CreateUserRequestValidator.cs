using FluentValidation;

namespace ClinixCore.Application.Users;

public sealed class CreateUserRequestValidator : AbstractValidator<CreateUserRequest>
{
    public const int MinimumPasswordLength = 8;

    // BCrypt silently truncates input beyond 72 bytes, so rejecting a longer password up front
    // avoids hashing work that would provide no extra entropy.
    public const int MaximumPasswordLength = 72;

    public const int MaximumNameLength = 100;

    public CreateUserRequestValidator()
    {
        // UserCreationService persists request.FirstName.Trim()/request.LastName.Trim(), so the
        // length limit must be checked against the trimmed value too - otherwise a name that's
        // only too long because of leading/trailing whitespace gets wrongly rejected.
        RuleFor(request => request.FirstName)
            .NotEmpty()
            .Must(firstName => firstName.Trim().Length <= MaximumNameLength)
            .WithMessage($"'First Name' must be {MaximumNameLength} characters or fewer.");

        RuleFor(request => request.LastName)
            .NotEmpty()
            .Must(lastName => lastName.Trim().Length <= MaximumNameLength)
            .WithMessage($"'Last Name' must be {MaximumNameLength} characters or fewer.");

        RuleFor(request => request.Email).NotEmpty().EmailAddress();
        RuleFor(request => request.Password).NotEmpty().MinimumLength(MinimumPasswordLength).MaximumLength(MaximumPasswordLength);
        RuleFor(request => request.Role).IsInEnum();
    }
}
