import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { logger } from '../../../shared/lib/logger'
import { useAuth } from '../../auth/hooks/useAuth'
import {
  createCorridorQueueConnection,
  JOIN_CORRIDOR_GROUP_METHOD,
  RECEIVE_QUEUE_UPDATE_METHOD,
} from '../services/corridorQueueHub'
import { mapQueueUpdateDtoToQueueUpdate } from '../services/queueMapper'
import type { QueueUpdate, QueueUpdateDto } from '../types/queue.types'

/** `live` only once the corridor's group is joined - a connected socket that isn't in the group yet
 * receives nothing. */
export type QueueConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'offline'

/** After the initial connection attempt fails, or the automatic reconnection gives up, try a
 * fresh start this often. */
const RESTART_DELAY_MS = 30_000

interface UseCorridorQueueConnectionOptions {
  onQueueUpdate: (update: QueueUpdate) => void
  /** Called every time the corridor's group is (re)joined - the moment to re-read the queue, since
   * any push sent while disconnected was missed. */
  onJoined: () => void
}

/**
 * Keeps a SignalR connection to the corridor-queue hub for as long as the calling screen is
 * mounted: joins the corridor's group after connecting and again after every reconnect, forwards
 * each `ReceiveQueueUpdate` push, and never gives up - a failed start or an exhausted reconnect is
 * retried every 30 s. The access token is read fresh on every (re)connect, so one the auth feature
 * refreshed in the meantime is used. Stops the connection on unmount.
 */
export function useCorridorQueueConnection(
  corridorId: string,
  { onQueueUpdate, onJoined }: UseCorridorQueueConnectionOptions,
): QueueConnectionStatus {
  const { accessToken } = useAuth()
  const accessTokenRef = useRef(accessToken)
  const [status, setStatus] = useState<QueueConnectionStatus>('connecting')
  const handleQueueUpdate = useEffectEvent(onQueueUpdate)
  const handleJoined = useEffectEvent(onJoined)

  useEffect(() => {
    accessTokenRef.current = accessToken
  }, [accessToken])

  useEffect(() => {
    let isActive = true
    let restartTimeoutId: ReturnType<typeof setTimeout> | undefined
    const connection = createCorridorQueueConnection(() => accessTokenRef.current ?? '')

    function scheduleRestart() {
      clearTimeout(restartTimeoutId)
      restartTimeoutId = setTimeout(() => void start(), RESTART_DELAY_MS)
    }

    async function joinCorridorGroup() {
      try {
        await connection.invoke(JOIN_CORRIDOR_GROUP_METHOD, corridorId)
        if (!isActive) {
          return
        }
        setStatus('live')
        handleJoined()
      } catch (error) {
        if (!isActive) {
          return
        }
        logger.warn('Joining the corridor queue group failed; restarting the connection', error)
        // Stopping fires `onclose`, which marks the connection offline and schedules a restart.
        void connection.stop()
      }
    }

    async function start() {
      try {
        await connection.start()
      } catch (error) {
        if (!isActive) {
          return
        }
        logger.warn('Connecting to the corridor queue hub failed; retrying later', error)
        setStatus('offline')
        scheduleRestart()
        return
      }
      if (isActive) {
        await joinCorridorGroup()
      }
    }

    connection.on(RECEIVE_QUEUE_UPDATE_METHOD, (payload: QueueUpdateDto) => {
      const update = mapQueueUpdateDtoToQueueUpdate(payload)
      if (isActive && update) {
        handleQueueUpdate(update)
      }
    })
    connection.onreconnecting(() => {
      if (isActive) {
        setStatus('reconnecting')
      }
    })
    connection.onreconnected(() => {
      if (isActive) {
        void joinCorridorGroup()
      }
    })
    connection.onclose(() => {
      if (isActive) {
        setStatus('offline')
        scheduleRestart()
      }
    })

    void start()

    return () => {
      isActive = false
      clearTimeout(restartTimeoutId)
      connection.off(RECEIVE_QUEUE_UPDATE_METHOD)
      void connection.stop()
    }
  }, [corridorId])

  return status
}
