import type { Role } from '../auth/types/auth.types'

/** Mirrors `MedicAccessGuard`'s coarse role gate, shared by `MedicSchedulesController`/
 * `MedicSpecialtiesController`: any other role can never view or configure a médico's schedule/
 * specialties. Drives this feature's route guard. */
export const MEDIC_CONFIGURATION_ROLES: readonly Role[] = ['Admin', 'Medic']

/**
 * Whether `actingRole` may pick *any* médico to configure, instead of always acting on
 * themselves - true only for `admin`. The real, institution-mode-derived rule (`admin` may
 * configure any médico only while an admin account exists anywhere - i.e. clinic mode; `medic`
 * may configure only themselves, only while no admin account exists anywhere - i.e. independent
 * mode) can't be fully determined client-side without a dedicated "institution mode" endpoint,
 * which clinix-core-server doesn't expose (mode is a derived, internal fact, never a stored
 * setting).
 *
 * A signed-in `admin` session trivially implies clinic mode (their own account is itself an admin
 * account), so `admin` is always correctly offered the médico picker here. A signed-in `medic`
 * session is always scoped to configuring themselves regardless of the real mode - the same
 * precedent already set by `features/specialties/specialtyAccessRules.ts`'s
 * `canCreateSpecialty` for the identical ambiguity. A medic whose institution actually turns out
 * to be in clinic mode still gets rejected server-side with `MEDIC_CONFIGURATION_NOT_ALLOWED`.
 */
export function canSelectAnyMedic(actingRole: Role): boolean {
  return actingRole === 'Admin'
}
