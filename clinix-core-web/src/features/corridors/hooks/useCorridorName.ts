import { useAuth } from '../../auth/hooks/useAuth'
import { CORRIDOR_MANAGEMENT_ROLES } from '../corridorAccessRules'
import type { Corridor } from '../types/corridors.types'
import { useCorridorDirectory } from './useCorridorDirectory'

interface UseCorridorNameResult {
  /** `null` while unknown - still resolving, not found, or not resolvable for this role. */
  corridorName: string | null
  isResolving: boolean
}

/**
 * Resolves a corridor's display name from its id: from router state when the screen was reached
 * through an in-app link, otherwise - for `display`, the only role allowed to list corridors - by
 * looking it up in the full corridor directory. Any other role (e.g. a médico opening the board
 * from a shared URL) gets `null` and the caller shows a generic title instead.
 */
export function useCorridorName(corridorId: string, routedCorridor: Corridor | undefined): UseCorridorNameResult {
  const { user } = useAuth()
  const canListCorridors = user !== null && CORRIDOR_MANAGEMENT_ROLES.includes(user.role)
  const shouldLookUp = routedCorridor === undefined && canListCorridors
  const { items: corridors, isLoading } = useCorridorDirectory(shouldLookUp)

  if (routedCorridor) {
    return { corridorName: routedCorridor.name, isResolving: false }
  }
  const corridor = corridors.find((candidate) => candidate.id === corridorId)
  return { corridorName: corridor?.name ?? null, isResolving: shouldLookUp && isLoading }
}
