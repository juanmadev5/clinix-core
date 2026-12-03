import type { Role } from '../auth/types/auth.types'

/** Mirrors `AuditEventsController`'s `[Authorize(Roles = "SysAdmin,Admin")]`: both see the whole
 * trail, unrestricted. Drives this feature's route guard. */
export const AUDIT_EVENT_VIEW_ROLES: readonly Role[] = ['SysAdmin', 'Admin']
