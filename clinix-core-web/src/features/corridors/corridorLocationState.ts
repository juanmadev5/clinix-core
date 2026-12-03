import type { Corridor } from './types/corridors.types'

/** Router state carried by every link into a corridor's screens (detail, board) - clinix-core-server
 * has no get-corridor-by-id endpoint, so the name travels with the navigation, the same way
 * `ClinicalRecordPage` receives its patient. Browser history keeps it across a reload. */
export interface CorridorLocationState {
  corridor: Corridor
}

export function buildCorridorLocationState(corridor: Corridor): CorridorLocationState {
  return { corridor }
}

/** The corridor carried in router state, only when it's the same corridor the URL names - router
 * state survives URL edits/history navigation, so a stale one must never title another corridor. */
export function getRoutedCorridor(locationState: unknown, corridorId: string): Corridor | undefined {
  const corridor = (locationState as Partial<CorridorLocationState> | null)?.corridor
  if (corridor?.id !== corridorId) {
    return undefined
  }
  return corridor
}
