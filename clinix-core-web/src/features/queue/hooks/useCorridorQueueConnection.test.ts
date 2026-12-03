import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { QueueUpdateDto } from '../types/queue.types'
import { useCorridorQueueConnection } from './useCorridorQueueConnection'

const { fakeSignalR, useAuthMock } = vi.hoisted(() => {
  type Handler = (...args: unknown[]) => void

  class FakeHubConnection {
    handlers = new Map<string, Handler>()
    reconnectingCallbacks: Handler[] = []
    reconnectedCallbacks: Handler[] = []
    closeCallbacks: Handler[] = []
    start = vi.fn(() => Promise.resolve())
    stop = vi.fn(() => Promise.resolve())
    invoke = vi.fn<(methodName: string, corridorId: string) => Promise<void>>(() => Promise.resolve())
    on(methodName: string, handler: Handler) {
      this.handlers.set(methodName, handler)
    }
    off = vi.fn((methodName: string) => {
      this.handlers.delete(methodName)
    })
    onreconnecting(callback: Handler) {
      this.reconnectingCallbacks.push(callback)
    }
    onreconnected(callback: Handler) {
      this.reconnectedCallbacks.push(callback)
    }
    onclose(callback: Handler) {
      this.closeCallbacks.push(callback)
    }
  }

  const state = {
    connections: [] as FakeHubConnection[],
    urls: [] as string[],
    accessTokenFactories: [] as (() => string)[],
    /** When set, the next built connection's first `start()` rejects. */
    shouldFailFirstStart: false,
  }

  class FakeHubConnectionBuilder {
    withUrl(url: string, options: { accessTokenFactory: () => string }) {
      state.urls.push(url)
      state.accessTokenFactories.push(options.accessTokenFactory)
      return this
    }
    withAutomaticReconnect() {
      return this
    }
    build() {
      const connection = new FakeHubConnection()
      if (state.shouldFailFirstStart) {
        connection.start.mockRejectedValueOnce(new Error('unreachable'))
      }
      state.connections.push(connection)
      return connection
    }
  }

  return { fakeSignalR: { state, FakeHubConnectionBuilder }, useAuthMock: vi.fn() }
})

vi.mock('@microsoft/signalr', () => ({ HubConnectionBuilder: fakeSignalR.FakeHubConnectionBuilder }))
vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'

const PATIENT_CALLED_PAYLOAD: QueueUpdateDto = {
  event_type: 'patient_called',
  appointment_id: 'appointment-1',
  medic_id: 'medic-1',
  medic_full_name: 'Grace Hopper',
  patient_id: 'patient-1',
  patient_full_name: 'Ada Lovelace',
  consulting_room_number: 12,
}

function latestConnection() {
  const connection = fakeSignalR.state.connections.at(-1)
  if (!connection) {
    throw new Error('No hub connection was built')
  }
  return connection
}

function renderConnection(onQueueUpdate = vi.fn(), onJoined = vi.fn()) {
  const rendered = renderHook(
    ({ corridorId }) => useCorridorQueueConnection(corridorId, { onQueueUpdate, onJoined }),
    { initialProps: { corridorId: CORRIDOR_ID } },
  )
  return { ...rendered, onQueueUpdate, onJoined }
}

describe('useCorridorQueueConnection', () => {
  beforeEach(() => {
    fakeSignalR.state.connections.length = 0
    fakeSignalR.state.urls.length = 0
    fakeSignalR.state.accessTokenFactories.length = 0
    fakeSignalR.state.shouldFailFirstStart = false
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'token-1' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given the hub accepts the connection', () => {
    it('then it connects to the corridor-queue hub, joins the corridor group and reports live', async () => {
      // When
      const { result, onJoined } = renderConnection()

      // Then
      await waitFor(() => expect(result.current).toBe('live'))
      expect(fakeSignalR.state.urls[0]).toMatch(/\/hubs\/corridor-queue$/)
      expect(latestConnection().invoke).toHaveBeenCalledWith('JoinCorridorGroup', CORRIDOR_ID)
      expect(onJoined).toHaveBeenCalledTimes(1)
    })

    it('then its access token factory always returns the latest token, so a reconnect uses a refreshed one', async () => {
      // Given
      const { result, rerender } = renderConnection()
      await waitFor(() => expect(result.current).toBe('live'))

      // When
      useAuthMock.mockReturnValue({ accessToken: 'token-2' })
      rerender({ corridorId: CORRIDOR_ID })

      // Then
      await waitFor(() => expect(fakeSignalR.state.accessTokenFactories[0]()).toBe('token-2'))
    })
  })

  describe('given the connection drops and comes back', () => {
    it('then it reports reconnecting, then joins the group again and asks for a refetch', async () => {
      // Given
      const { result, onJoined } = renderConnection()
      await waitFor(() => expect(result.current).toBe('live'))
      const connection = latestConnection()

      // When
      act(() => connection.reconnectingCallbacks.forEach((callback) => callback()))

      // Then
      expect(result.current).toBe('reconnecting')

      // When
      act(() => connection.reconnectedCallbacks.forEach((callback) => callback('new-connection-id')))

      // Then
      await waitFor(() => expect(result.current).toBe('live'))
      expect(connection.invoke).toHaveBeenCalledTimes(2)
      expect(connection.invoke).toHaveBeenLastCalledWith('JoinCorridorGroup', CORRIDOR_ID)
      expect(onJoined).toHaveBeenCalledTimes(2)
    })
  })

  describe('given a ReceiveQueueUpdate push', () => {
    it('then it forwards the update mapped to the view model', async () => {
      // Given
      const { result, onQueueUpdate } = renderConnection()
      await waitFor(() => expect(result.current).toBe('live'))

      // When
      act(() => latestConnection().handlers.get('ReceiveQueueUpdate')?.(PATIENT_CALLED_PAYLOAD))

      // Then
      expect(onQueueUpdate).toHaveBeenCalledWith({
        eventType: 'patientCalled',
        appointmentId: 'appointment-1',
        medicId: 'medic-1',
        medicFullName: 'Grace Hopper',
        patientId: 'patient-1',
        patientFullName: 'Ada Lovelace',
        consultingRoomNumber: 12,
      })
    })

    it('then it ignores an event type this client does not know', async () => {
      // Given
      const { result, onQueueUpdate } = renderConnection()
      await waitFor(() => expect(result.current).toBe('live'))

      // When
      act(() => latestConnection().handlers.get('ReceiveQueueUpdate')?.({ ...PATIENT_CALLED_PAYLOAD, event_type: 'unknown' }))

      // Then
      expect(onQueueUpdate).not.toHaveBeenCalled()
    })
  })

  describe('given the initial connection fails', () => {
    it('then it reports offline and tries a fresh start 30 s later', async () => {
      // Given
      vi.useFakeTimers()
      fakeSignalR.state.shouldFailFirstStart = true
      const { result } = renderConnection()
      const connection = latestConnection()

      // When
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })

      // Then
      expect(result.current).toBe('offline')

      // When
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000)
      })

      // Then
      expect(connection.start).toHaveBeenCalledTimes(2)
      expect(result.current).toBe('live')
    })
  })

  describe('given the screen unmounts', () => {
    it('then it stops the connection and stops listening', async () => {
      // Given
      const { result, unmount } = renderConnection()
      await waitFor(() => expect(result.current).toBe('live'))
      const connection = latestConnection()

      // When
      unmount()

      // Then
      expect(connection.stop).toHaveBeenCalledTimes(1)
      expect(connection.off).toHaveBeenCalledWith('ReceiveQueueUpdate')
    })
  })
})
