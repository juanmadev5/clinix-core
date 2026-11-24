namespace ClinixCore.Application.Auth;

/// <summary>
/// Self-service password change use case: validates the acting user's current password (the
/// exact same check whether it's a real password or the fixed temporary one from a reset - this
/// isn't reset-specific logic), then persists the new one and clears any pending forced-change
/// state (<see cref="ClinixCore.Domain.Users.User.MustChangePassword"/>). Implemented by
/// <see cref="ChangePasswordService"/>.
/// </summary>
public interface IChangePasswordService
{
    Task ChangePasswordAsync(Guid actingUserId, ChangePasswordRequest request, CancellationToken cancellationToken);
}
