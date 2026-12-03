import type { Role } from '../auth/types/auth.types'

/**
 * Mirrors `PatientsController`'s flat role gate (`RoleGroups.ReceptionMedicSpecial`) for both
 * `POST` and `GET /api/v1/patients` - unlike Specialties/médico configuration, this isn't
 * institution-mode-derived: `reception` registers patients in the clinic case, `medic`/`special`
 * do it in the independent case (no `reception` account can ever exist there), and `admin`/
 * `sys_admin`/`display` can never create or list patients, consistent with `admin`/`sys_admin`
 * never accessing patient data at all. Drives this feature's route guard; since create and list
 * share the exact same role set, there's no separate "can create" function the way
 * `specialtyAccessRules.ts`'s `canCreateSpecialty` differs from its own view-role constant.
 */
export const PATIENT_ACCESS_ROLES: readonly Role[] = ['Reception', 'Medic', 'Special']
