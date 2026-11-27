namespace ClinixCore.Domain;

/// <summary>
/// Named multi-role combinations for <c>[Authorize(Roles = "...")]</c> attributes, each built from
/// <see cref="Role"/> members via <c>nameof</c> so a future rename of a <see cref="Role"/> member
/// fails the build instead of silently drifting out of sync with the attribute string. Only the
/// combinations controllers actually use today, not every mathematically possible subset of
/// <see cref="Role"/>.
/// </summary>
public static class RoleGroups
{
    /// <summary>
    /// Reception, the lone médico, and their special in independent mode - the roles that operate
    /// the turnos/patient-registry circuit (appointments, available slots, patient registration,
    /// specialty-médico lookup), as opposed to institution configuration or account management.
    /// </summary>
    public const string ReceptionMedicSpecial = nameof(Role.Reception) + "," + nameof(Role.Medic) + "," + nameof(Role.Special);

    /// <summary>
    /// Admin, or the lone médico in independent mode - who configures the institution's clinical
    /// setup (médico schedules, médico-specialty enablement, specialty definitions).
    /// </summary>
    public const string InstitutionConfiguration = nameof(Role.Admin) + "," + nameof(Role.Medic);

    /// <summary>
    /// Admin, médico, and reception - who may view institution-defined specialties (reception needs
    /// the list to route a booking by specialty). Narrower at the action level restricts specialty
    /// creation itself to <see cref="InstitutionConfiguration"/>.
    /// </summary>
    public const string SpecialtyVisibility = nameof(Role.Admin) + "," + nameof(Role.Medic) + "," + nameof(Role.Reception);

    /// <summary>
    /// SysAdmin, admin, and médico - who may ever call a user-account-management endpoint (create,
    /// deactivate/reactivate, reset password), following the same creation hierarchy enforced by
    /// <see cref="Users.UserRoleHierarchy"/>.
    /// </summary>
    public const string UserAccountManagement = nameof(Role.SysAdmin) + "," + nameof(Role.Admin) + "," + nameof(Role.Medic);

    /// <summary>
    /// Médico and special - the only roles IPatientAccessGuard can ever grant access to a
    /// patient's historia clínica for, regardless of institution mode. Every clinical-data
    /// controller (diagnósticos, recetas, alergias, adjuntos) narrows to this at the class level;
    /// the per-patient, mode-aware decision itself lives in the guard, not the attribute.
    /// </summary>
    public const string MedicSpecial = nameof(Role.Medic) + "," + nameof(Role.Special);

    /// <summary>
    /// Display, médico, special, and reception - who may read a corridor's live waiting-room
    /// queue. The data itself (patient name, consulting room, médico) is exactly what a corridor's
    /// physical screen already shows a waiting room full of patients, so it isn't restricted by
    /// historia-clínica-style patient-identity rules - it's operational routing data, not clinical
    /// data. SysAdmin/Admin are still excluded, consistent with this project's standing rule that
    /// neither ever accesses patient-identifying information.
    /// </summary>
    public const string QueueVisibility =
        nameof(Role.Display) + "," + nameof(Role.Medic) + "," + nameof(Role.Special) + "," + nameof(Role.Reception);

    /// <summary>
    /// SysAdmin and admin - who may view the persisted audit-events trail. Admin already has
    /// visibility into every other admin account's actions by virtue of managing them, so this adds
    /// no data admin couldn't otherwise infer; it never includes any role with historia-clínica
    /// access, since the audit trail is operational/business-action data, not clinical data.
    /// </summary>
    public const string SysAdminAdmin = nameof(Role.SysAdmin) + "," + nameof(Role.Admin);
}
