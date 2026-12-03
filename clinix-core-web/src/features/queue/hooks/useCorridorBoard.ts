import { useCallback, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import type { CorridorQueue, QueueUpdate } from '../types/queue.types'
import { QUEUE_POLLING_INTERVAL_MS } from './queueRefreshIntervals'
import { useCorridorQueue } from './useCorridorQueue'
import { useCorridorQueueConnection } from './useCorridorQueueConnection'
import type { QueueConnectionStatus } from './useCorridorQueueConnection'
import { useInterval } from './useInterval'

/** The latest call plus the few before it - what the board's "now calling" panel lists. */
const MAXIMUM_RECENT_CALLS = 4

interface UseCorridorBoardResult {
  queue: CorridorQueue | null
  isLoading: boolean
  loadError: AppError | null
  /** `patient_called` pushes received since the board opened, most recent first. */
  recentCalls: QueueUpdate[]
  connectionStatus: QueueConnectionStatus
}

/**
 * Everything the corridor board shows, kept current: the queue is loaded once, then re-read on
 * every real-time push (simpler and always correct, instead of patching the state locally) and on
 * every (re)join of the corridor's group, to catch up on pushes missed while disconnected. While
 * the real-time connection is down, or the last read failed, the queue is polled every 30 s
 * instead. Each `patient_called` push is added to `recentCalls` and handed to `onPatientCalled`
 * (the voice announcement).
 */
export function useCorridorBoard(
  corridorId: string,
  onPatientCalled: (call: QueueUpdate) => void,
): UseCorridorBoardResult {
  const { queue, isLoading, loadError, refetch } = useCorridorQueue(corridorId)
  const [recentCalls, setRecentCalls] = useState<QueueUpdate[]>([])

  const handleQueueUpdate = useCallback(
    (update: QueueUpdate) => {
      refetch()
      if (update.eventType !== 'patientCalled') {
        return
      }
      setRecentCalls((calls) =>
        [update, ...calls.filter((call) => call.appointmentId !== update.appointmentId)].slice(0, MAXIMUM_RECENT_CALLS),
      )
      onPatientCalled(update)
    },
    [onPatientCalled, refetch],
  )

  const connectionStatus = useCorridorQueueConnection(corridorId, {
    onQueueUpdate: handleQueueUpdate,
    onJoined: refetch,
  })

  useInterval(refetch, QUEUE_POLLING_INTERVAL_MS, connectionStatus !== 'live' || loadError !== null)

  return { queue, isLoading, loadError, recentCalls, connectionStatus }
}
