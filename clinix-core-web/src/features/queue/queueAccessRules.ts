import type { Role } from '../auth/types/auth.types'

/**
 * Mirrors clinix-core-server's `RoleGroups.QueueVisibility` - the gate on both
 * `GET /api/v1/corridors/{id}/queue` and the `/hubs/corridor-queue` SignalR hub: `display`,
 * `medic`, `special` and `reception`. `sys_admin`/`admin` never see patient-identifying data.
 * Drives the corridor board's route guard.
 */
export const QUEUE_VISIBILITY_ROLES: readonly Role[] = ['Display', 'Medic', 'Special', 'Reception']

/** Mirrors the médico-only gate on the médico's own queue, call-next and complete endpoints - the
 * attention screen's nav entry and route guard. */
export const MEDIC_QUEUE_ROLES: readonly Role[] = ['Medic']
