import type { Role } from '../auth/types/auth.types'

/** Mirrors `SpecialtiesController`'s role gate for `GET /api/v1/specialties` - any of these
 * roles may view the list (no finer-grained read rule). Drives this feature's route guard. */
export const SPECIALTY_VIEW_ROLES: readonly Role[] = ['Admin', 'Medic', 'Reception']

/**
 * Mirrors `SpecialtiesController`'s coarse role gate for `POST /api/v1/specialties` (requires a
 * valid JWT with role `admin` or `medic`). The real, institution-mode-derived rule - `admin`
 * always allowed (clinic mode), the lone `medic` allowed only while no `admin` account exists
 * anywhere (independent mode) - can't be fully determined client-side without a dedicated
 * "institution mode" endpoint, which clinix-core-server doesn't expose (mode is a derived,
 * internal fact, never a stored setting - see `ClinixCore.Domain.Users.IInstitutionModeProvider`).
 *
 * A signed-in `admin` session trivially implies clinic mode (their own account is itself an admin
 * account), so `admin` is always correctly offered the create action here. A signed-in `medic`
 * session can't be told apart client-side from "the lone independent médico" vs. "a regular médico
 * in a clinic that already has an admin" - so this only narrows to the coarse role check, same as
 * `features/users/userRoleHierarchy.ts` already does for its own one-time-ever/no-admin-exists
 * gates. A medic in clinic mode who attempts creation still gets rejected server-side with
 * `SPECIALTY_CREATION_NOT_ALLOWED`, surfaced as a normal form error.
 */
export function canCreateSpecialty(role: Role): boolean {
  return role === 'Admin' || role === 'Medic'
}
