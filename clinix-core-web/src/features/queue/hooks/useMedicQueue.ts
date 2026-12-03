import { useCallback, useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { queueService } from '../services'
import type { MedicQueue, QueueAppointment } from '../types/queue.types'
import { QUEUE_POLLING_INTERVAL_MS } from './queueRefreshIntervals'
import { useInterval } from './useInterval'

interface UseMedicQueueResult {
  queue: MedicQueue | null
  /** True only until the first load settles; background refreshes never flip it back. */
  isLoading: boolean
  loadError: AppError | null
  callNextPatient: () => Promise<QueueAppointment | null>
  completeCurrentConsultation: () => Promise<QueueAppointment | null>
  isCallingNext: boolean
  isCompleting: boolean
  /** The last call-next/complete failure, cleared when the next action starts. */
  actionError: AppError | null
}

/**
 * The signed-in médico's own queue for today plus the two actions on it. Re-reads the queue after
 * every action - successful or not, since a failure like `MEDIC_ALREADY_ATTENDING` means what's on
 * screen is stale - and every 30 s, since turnos keep being booked and another tab may act too.
 * The médico's id is their own account id from the session, the only id the backend accepts here.
 */
export function useMedicQueue(): UseMedicQueueResult {
  const { user, accessToken } = useAuth()
  const medicId = user?.id ?? null
  const [queue, setQueue] = useState<MedicQueue | null>(null)
  const [hasSettled, setHasSettled] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)
  const [refetchCount, setRefetchCount] = useState(0)
  const [isCallingNext, setIsCallingNext] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)
  const [actionError, setActionError] = useState<AppError | null>(null)

  const refetch = useCallback(() => setRefetchCount((count) => count + 1), [])
  useInterval(refetch, QUEUE_POLLING_INTERVAL_MS)

  useEffect(() => {
    if (!accessToken || !medicId) {
      return
    }
    let isLatestRequest = true

    async function fetchQueue(token: string, ownMedicId: string) {
      try {
        const result = await queueService.getMedicQueue(ownMedicId, token)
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

    void fetchQueue(accessToken, medicId)

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, medicId, refetchCount])

  const callNextPatient = useCallback(async (): Promise<QueueAppointment | null> => {
    if (!accessToken || !medicId) {
      return null
    }
    setIsCallingNext(true)
    setActionError(null)
    try {
      return await queueService.callNextPatient(medicId, accessToken)
    } catch (error) {
      setActionError(toAppError(error))
      return null
    } finally {
      setIsCallingNext(false)
      refetch()
    }
  }, [accessToken, medicId, refetch])

  const currentAppointmentId = queue?.currentPatient?.appointmentId ?? null

  const completeCurrentConsultation = useCallback(async (): Promise<QueueAppointment | null> => {
    if (!accessToken || !currentAppointmentId) {
      return null
    }
    setIsCompleting(true)
    setActionError(null)
    try {
      return await queueService.completeAppointment(currentAppointmentId, accessToken)
    } catch (error) {
      setActionError(toAppError(error))
      return null
    } finally {
      setIsCompleting(false)
      refetch()
    }
  }, [accessToken, currentAppointmentId, refetch])

  return {
    queue,
    isLoading: !hasSettled,
    loadError,
    callNextPatient,
    completeCurrentConsultation,
    isCallingNext,
    isCompleting,
    actionError,
  }
}
