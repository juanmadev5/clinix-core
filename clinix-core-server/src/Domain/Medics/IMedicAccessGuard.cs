using ClinixCore.Domain.Users;

namespace ClinixCore.Domain.Medics;

/// <summary>
/// Shared authorization rule for any médico-scoped configuration resource (schedule,
/// specialty enablement): resolves the target médico by id, requiring role Medic, and enforces
/// the one view/configure permission rule every such resource needs - who may view is wider than
/// who may configure, see each method's own doc comment.
/// </summary>
public interface IMedicAccessGuard
{
    /// <summary>
    /// Confirms the acting user may view <paramref name="medicId"/>'s configuration - the
    /// institution's admin (any médico) or the médico themselves (their own only) - and that
    /// <paramref name="medicId"/> actually resolves to an existing user with role Medic, throwing
    /// <see cref="MedicNotFoundException"/> otherwise.
    /// </summary>
    Task EnsureCanViewAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);

    /// <summary>
    /// Confirms the acting user may configure <paramref name="medicId"/> - admin, while an admin
    /// account exists anywhere (clinic mode), may configure any médico; otherwise (independent
    /// mode) only the médico themselves, and only their own - and that <paramref name="medicId"/>
    /// actually resolves to an existing user with role Medic, throwing
    /// <see cref="MedicNotFoundException"/> otherwise.
    /// </summary>
    Task EnsureCanConfigureAsync(Guid medicId, Guid actingUserId, Role actingUserRole, CancellationToken cancellationToken);
}
