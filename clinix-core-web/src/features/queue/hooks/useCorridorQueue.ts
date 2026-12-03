import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { queueService } from '../services'
import type { CorridorQueue } from '../types/queue.types'

interface UseCorridorQueueResult {
  /** The last successfully loaded state - kept on screen through a failed refresh. */
  queue: CorridorQueue | null
  /** True only until the first load settles; background refreshes never flip it back. */
  isLoading: boolean
  /** The latest load's failure, cleared by the next successful one. */
  loadError: AppError | null
  refetch: () => void
}

/** A corridor's waiting-room state, re-read on demand (a real-time push, a reconnect, the
 * fallback poll). A response that arrives after a newer refresh started is ignored. */
export function useCorridorQueue(corridorId: string): UseCorridorQueueResult {
  const { accessToken } = useAuth()
  const [queue, setQueue] = useState<CorridorQueue | null>(null)
  const [hasSettled, setHasSettled] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchQueue(token: string) {
      try {
        const result = await queueService.getCorridorQueue(corridorId, token)
        if (isLatestRequest) {
          setQueue(result)
          setLoadError(null)
        }
      } catch (error) {
        if (isLatestRequest) {
          setLoadError(toAppError(error))
        }
      } finally {
        if (isLatestRequest) {
          setHasSettled(true)
        }
      }
    }

    void fetchQueue(accessToken)

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, corridorId, refetchCount])

  return { queue, isLoading: !hasSettled, loadError, refetch }
}
