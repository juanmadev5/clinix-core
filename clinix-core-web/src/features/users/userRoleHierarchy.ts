import type { Role } from '../auth/types/auth.types'

/** Mirrors clinix-core-server's `RoleGroups.UserAccountManagement` - the only roles that may ever
 * reach a user-account-management endpoint at all (the fine-grained "who can create/act on
 * whom" rule is `ROLE_HIERARCHY` below). Drives this feature's route guard. */
export const USER_ACCOUNT_MANAGEMENT_ROLES: readonly Role[] = ['SysAdmin', 'Admin', 'Medic']

const ADMIN_ROLE: Role = 'Admin'

/**
 * Mirrors clinix-core-server's `ClinixCore.Domain.Users.UserRoleHierarchy.CanActOnRole` exactly -
 * the same role-pair table shared verbatim by account creation, deactivation/reactivation, and
 * password reset: sys_admin over admin/medic, admin over admin/medic/reception/display, medic
 * over special. The server still re-checks this on every request (and additionally enforces
 * creation's own one-time-ever/no-admin-exists gates, which aren't knowable client-side without a
 * dedicated endpoint) - this only keeps the UI from ever offering an action the backend would
 * reject anyway.
 */
const ROLE_HIERARCHY: Record<Role, readonly Role[]> = {
  SysAdmin: ['Admin', 'Medic'],
  Admin: ['Admin', 'Medic', 'Reception', 'Display'],
  Medic: ['Special'],
  Special: [],
  Reception: [],
  Display: [],
}

/** Whether `actingRole` may create/deactivate/reactivate/reset the password of an account with
 * `targetRole`, per the base role-pair hierarchy (self-action is a separate, caller-side check). */
export function canActOnRole(actingRole: Role, targetRole: Role): boolean {
  return ROLE_HIERARCHY[actingRole].includes(targetRole)
}

/** The roles `actingRole` may create - drives the "create account" form's role options, so the UI
 * never offers a role the backend would reject with `USER_CREATION_NOT_ALLOWED` anyway. */
export function getCreatableRoles(actingRole: Role): Role[] {
  return [...ROLE_HIERARCHY[actingRole]]
}

/** Step-up re-authentication (the acting admin's own current password) is required only when an
 * `admin` acts on another `admin` account - every other allowed acting-role/target-role pair never
 * needs it, per clinix-core-server's `UserActionTargetResolver`. */
export function requiresStepUpReauthentication(actingRole: Role, targetRole: Role): boolean {
  return actingRole === ADMIN_ROLE && targetRole === ADMIN_ROLE
}

const ALL_ROLES: readonly Role[] = ['SysAdmin', 'Admin', 'Medic', 'Special', 'Reception', 'Display']
const SYS_ADMIN_VISIBLE_ROLES: readonly Role[] = ['Admin', 'Medic']

/**
 * Mirrors clinix-core-server's `UserListingService.BuildVisibilityScopedFilter` exactly - this is
 * a *visibility* rule, stricter than (and separate from) `ROLE_HIERARCHY` above, which is about
 * permission to act on an account, not permission to see one. Drives which options the "filter by
 * role" control on the accounts list offers: `admin` sees every account, so every role is a
 * meaningful filter; `sys_admin` only ever sees the `admin`/`medic` account it itself created, so
 * only those two roles are meaningful filters; `medic` only ever sees the `special` accounts it
 * itself created - the server silently overrides any requested role to `special` for a medic
 * caller, so a role filter would be meaningless there and the control is hidden entirely (empty
 * array).
 */
export function getListRoleFilterOptions(actingRole: Role): readonly Role[] {
  if (actingRole === ADMIN_ROLE) {
    return ALL_ROLES
  }
  if (actingRole === 'SysAdmin') {
    return SYS_ADMIN_VISIBLE_ROLES
  }
  return []
}
