import { useCallback } from 'react'
import { corridorsService } from '../services'
import type { MedicCorridorAssignment } from '../types/corridors.types'
import { CORRIDOR_LIST_PAGE_SIZE } from './corridorPageSizes'
import { usePagedList } from './usePagedList'
import type { UsePagedListResult } from './usePagedList'

/** The médicos currently assigned to one corridor, paginated, most recently assigned first. */
export function useMedicAssignmentList(corridorId: string): UsePagedListResult<MedicCorridorAssignment> {
  const fetchPage = useCallback(
    (page: number, accessToken: string) =>
      corridorsService.listMedicAssignments(corridorId, page, CORRIDOR_LIST_PAGE_SIZE, accessToken),
    [corridorId],
  )
  return usePagedList(fetchPage)
}
