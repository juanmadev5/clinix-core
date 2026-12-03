import { useCallback } from 'react'
import { corridorsService } from '../services'
import type { Corridor } from '../types/corridors.types'
import { MAXIMUM_PAGE_SIZE } from './corridorPageSizes'
import { useAllPages } from './useAllPages'
import type { UseAllPagesResult } from './useAllPages'

/**
 * Every corridor, loaded in full - clinix-core-server has no get-corridor-by-id endpoint, so this
 * is how a corridor's name is resolved from the id in a URL, and how the assign dialog names the
 * corridor an eligible médico currently works in. `display`-only, like every corridor endpoint, so
 * callers pass `isEnabled: false` for any other role.
 */
export function useCorridorDirectory(isEnabled = true): UseAllPagesResult<Corridor> {
  const fetchPage = useCallback(
    (page: number, accessToken: string) => corridorsService.listCorridors(page, MAXIMUM_PAGE_SIZE, accessToken),
    [],
  )
  return useAllPages(fetchPage, isEnabled)
}
