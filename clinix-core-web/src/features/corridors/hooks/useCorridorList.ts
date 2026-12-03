import { useCallback } from 'react'
import { corridorsService } from '../services'
import type { Corridor } from '../types/corridors.types'
import { CORRIDOR_LIST_PAGE_SIZE } from './corridorPageSizes'
import { usePagedList } from './usePagedList'
import type { UsePagedListResult } from './usePagedList'

/** The corridors list screen's paginated listing. */
export function useCorridorList(): UsePagedListResult<Corridor> {
  const fetchPage = useCallback(
    (page: number, accessToken: string) => corridorsService.listCorridors(page, CORRIDOR_LIST_PAGE_SIZE, accessToken),
    [],
  )
  return usePagedList(fetchPage)
}
