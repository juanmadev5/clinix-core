import type { Role } from '../auth/types/auth.types'

/** Roles allowed to read the agenda. The list response separately reports whether the
 * current institution mode allows the caller to book, cancel, or reschedule. */
export const APPOINTMENT_ACCESS_ROLES: readonly Role[] = ['Reception', 'Medic', 'Special']
