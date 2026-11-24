namespace ClinixCore.Domain.Users;

/// <summary>
/// The role-pair hierarchy "who outranks whom for account management" - sys_admin over
/// admin/medic, admin over admin/medic/reception/display, medic over special - shared, verbatim,
/// by account creation, account deactivation/reactivation, and password reset. Each use case
/// layers its own further gate on top of this base pair check where it needs one: creation adds
/// sys_admin's one-time-ever rule and medic's "no admin exists anywhere" independent-mode rule,
/// since those are about which NEW account may come into existence. Deactivation/reactivation and
/// password reset act on an account that already exists, so neither gate applies there - see
/// UserDeactivationService/PasswordResetService in Application/Users. Admin outranking another
/// admin (not just medic/reception/display) is a deliberate, project-owner-confirmed decision: a
/// real hospital needs more than one admin account, not just the one sys_admin bootstraps once -
/// every use case built on this hierarchy also disallows self-action, so an admin still can never
/// act on their own account.
/// </summary>
public static class UserRoleHierarchy
{
    public static bool CanActOnRole(Role actingRole, Role targetRole) =>
        actingRole switch
        {
            Role.SysAdmin => targetRole is Role.Admin or Role.Medic,
            Role.Admin => targetRole is Role.Admin or Role.Medic or Role.Reception or Role.Display,
            Role.Medic => targetRole == Role.Special,
            _ => false
        };
}
