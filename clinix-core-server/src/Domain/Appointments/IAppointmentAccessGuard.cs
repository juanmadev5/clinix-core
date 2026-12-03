namespace ClinixCore.Domain.Appointments;

/// <summary>
/// Enforces who may create, cancel, or reschedule an appointment under the current institution
/// mode. Viewing has its own, wider rule that isn't enforced here - see AppointmentService.
/// </summary>
public interface IAppointmentAccessGuard
{
    Task<bool> CanManageAsync(Role actingUserRole, CancellationToken cancellationToken);

    /// <summary>
    /// Confirms the acting role may create/cancel/reschedule an appointment: only reception while
    /// an admin account exists anywhere (clinic mode), or only medic/special while none does
    /// (independent mode) - mirroring the same mode derivation already used for specialty creation
    /// and médico configuration. At most one médico account can exist while no admin does, so the
    /// acting role alone already identifies the one médico independent mode allows; no further
    /// médico-identity check is needed here.
    /// </summary>
    Task EnsureCanManageAsync(Role actingUserRole, CancellationToken cancellationToken);
}
