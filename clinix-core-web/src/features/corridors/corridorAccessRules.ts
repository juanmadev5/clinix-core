import type { Role } from '../auth/types/auth.types'

/**
 * Mirrors clinix-core-server's flat `display`-only gate on every corridor, consulting-room and
 * médico↔corridor assignment action (`CorridorsController`, `MedicCorridorAssignmentsController`,
 * `GET /api/v1/medics/corridor-eligible`) - not institution-mode-derived: `display` is the only
 * role that ever manages the waiting-room signage catalog. Drives this feature's nav entry and
 * route guards.
 */
export const CORRIDOR_MANAGEMENT_ROLES: readonly Role[] = ['Display']
