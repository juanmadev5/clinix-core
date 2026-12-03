import { useCallback } from 'react'
import { corridorsService } from '../services'
import type { ConsultingRoom } from '../types/corridors.types'
import { CORRIDOR_LIST_PAGE_SIZE } from './corridorPageSizes'
import { usePagedList } from './usePagedList'
import type { UsePagedListResult } from './usePagedList'

/** One corridor's consulting rooms, paginated, ordered by number. */
export function useConsultingRoomList(corridorId: string): UsePagedListResult<ConsultingRoom> {
  const fetchPage = useCallback(
    (page: number, accessToken: string) =>
      corridorsService.listConsultingRooms(corridorId, page, CORRIDOR_LIST_PAGE_SIZE, accessToken),
    [corridorId],
  )
  return usePagedList(fetchPage)
}
