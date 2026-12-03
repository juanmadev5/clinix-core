import { useCallback } from 'react'
import { corridorsService } from '../services'
import type { CorridorEligibleMedic } from '../types/corridors.types'
import { MAXIMUM_PAGE_SIZE } from './corridorPageSizes'
import { useAllPages } from './useAllPages'
import type { UseAllPagesResult } from './useAllPages'

/**
 * Every médico eligible for a corridor assignment, loaded in full: the assign dialog filters it
 * client-side, and the assigned-médicos panel looks each assignment's consulting room number up in
 * it - `MedicCorridorAssignmentResponse` itself carries no room number.
 */
export function useCorridorEligibleMedics(): UseAllPagesResult<CorridorEligibleMedic> {
  const fetchPage = useCallback(
    (page: number, accessToken: string) =>
      corridorsService.listCorridorEligibleMedics(page, MAXIMUM_PAGE_SIZE, accessToken),
    [],
  )
  return useAllPages(fetchPage)
}
