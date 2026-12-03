import type { Role } from '../auth/types/auth.types'

/** Mirrors the access-grant and patient-lookup endpoints' `[Authorize(Roles = "Admin")]`: only an
 * institution admin decides who may open a patient's historia clínica - and never sees its content
 * itself. Drives this feature's route guard. */
export const PATIENT_ACCESS_GRANT_ROLES: readonly Role[] = ['Admin']

/** The only account roles a grant can name - mirrors `PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE`'s rule
 * (an existing `medic` or `special` account). */
export const PATIENT_ACCESS_GRANTEE_ROLES: readonly Role[] = ['Medic', 'Special']
