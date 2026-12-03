import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { QueueUpdate } from '../types/queue.types'
import { useCorridorBoard } from './useCorridorBoard'

const { useCorridorQueueMock, useCorridorQueueConnectionMock } = vi.hoisted(() => ({
  useCorridorQueueMock: vi.fn(),
  useCorridorQueueConnectionMock: vi.fn(),
}))

vi.mock('./useCorridorQueue', () => ({ useCorridorQueue: useCorridorQueueMock }))
vi.mock('./useCorridorQueueConnection', () => ({ useCorridorQueueConnection: useCorridorQueueConnectionMock }))

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'

function buildCall(overrides: Partial<QueueUpdate> = {}): QueueUpdate {
  return {
    eventType: 'patientCalled',
    appointmentId: 'appointment-1',
    medicId: 'medic-1',
    medicFullName: 'Grace Hopper',
    patientId: 'patient-1',
    patientFullName: 'Ada Lovelace',
    consultingRoomNumber: 12,
    ...overrides,
  }
}

interface ConnectionOptions {
  onQueueUpdate: (update: QueueUpdate) => void
  onJoined: () => void
}

function latestConnectionOptions(): ConnectionOptions {
  return useCorridorQueueConnectionMock.mock.calls.at(-1)?.[1] as ConnectionOptions
}

describe('useCorridorBoard', () => {
  const refetch = vi.fn()

  beforeEach(() => {
    refetch.mockReset()
    useCorridorQueueMock.mockReturnValue({ queue: null, isLoading: false, loadError: null, refetch })
    useCorridorQueueConnectionMock.mockReset()
    useCorridorQueueConnectionMock.mockReturnValue('live')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given a patient_called push', () => {
    it('then it refetches the queue, lists the call first and announces it', () => {
      // Given
      const onPatientCalled = vi.fn()
      const { result } = renderHook(() => useCorridorBoard(CORRIDOR_ID, onPatientCalled))
      const firstCall = buildCall()
      const secondCall = buildCall({ appointmentId: 'appointment-2', patientFullName: 'Alan Turing' })

      // When
      act(() => latestConnectionOptions().onQueueUpdate(firstCall))
      act(() => latestConnectionOptions().onQueueUpdate(secondCall))

      // Then
      expect(refetch).toHaveBeenCalledTimes(2)
      expect(result.current.recentCalls).toEqual([secondCall, firstCall])
      expect(onPatientCalled).toHaveBeenCalledWith(secondCall)
    })
  })

  describe('given an appointment_completed push', () => {
    it('then it refetches the queue without announcing anything', () => {
      // Given
      const onPatientCalled = vi.fn()
      const { result } = renderHook(() => useCorridorBoard(CORRIDOR_ID, onPatientCalled))

      // When
      act(() => latestConnectionOptions().onQueueUpdate(buildCall({ eventType: 'appointmentCompleted' })))

      // Then
      expect(refetch).toHaveBeenCalledTimes(1)
      expect(result.current.recentCalls).toEqual([])
      expect(onPatientCalled).not.toHaveBeenCalled()
    })
  })

  describe('given the real-time connection is down', () => {
    it('then it polls the queue every 30 s', () => {
      // Given
      vi.useFakeTimers()
      useCorridorQueueConnectionMock.mockReturnValue('offline')
      renderHook(() => useCorridorBoard(CORRIDOR_ID, vi.fn()))

      // When
      act(() => vi.advanceTimersByTime(60_000))

      // Then
      expect(refetch).toHaveBeenCalledTimes(2)
    })
  })

  describe('given the real-time connection is live', () => {
    it('then it does not poll', () => {
      // Given
      vi.useFakeTimers()
      renderHook(() => useCorridorBoard(CORRIDOR_ID, vi.fn()))

      // When
      act(() => vi.advanceTimersByTime(60_000))

      // Then
      expect(refetch).not.toHaveBeenCalled()
    })
  })
})
