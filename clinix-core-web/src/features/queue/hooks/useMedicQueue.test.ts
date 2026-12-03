import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MEDIC_ALREADY_ATTENDING_CODE } from '../services/queueErrorCodes'
import type { MedicQueue } from '../types/queue.types'
import { useMedicQueue } from './useMedicQueue'

const { queueServiceMock, useAuthMock } = vi.hoisted(() => ({
  queueServiceMock: { getMedicQueue: vi.fn(), callNextPatient: vi.fn(), completeAppointment: vi.fn() },
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({ queueService: queueServiceMock }))
vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const MEDIC_ID = 'medic-1'
const ACCESS_TOKEN = 'fake-token'

const ATTENDING_QUEUE: MedicQueue = {
  medicId: MEDIC_ID,
  medicFirstName: 'Grace',
  medicLastName: 'Hopper',
  consultingRoomNumber: 12,
  currentPatient: { appointmentId: 'appointment-1', patientId: 'patient-1', patientFullName: 'Ada Lovelace' },
  waitingQueue: [],
}

const CALLED_APPOINTMENT = {
  appointmentId: 'appointment-2',
  patientId: 'patient-2',
  patientFullName: 'Alan Turing',
  startTime: '09:30:00',
}

describe('useMedicQueue', () => {
  beforeEach(() => {
    Object.values(queueServiceMock).forEach((mock) => mock.mockReset())
    useAuthMock.mockReturnValue({ user: { id: MEDIC_ID, email: 'medic@clinixcore.test', role: 'Medic' }, accessToken: ACCESS_TOKEN })
    queueServiceMock.getMedicQueue.mockResolvedValue(ATTENDING_QUEUE)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given a signed-in médico', () => {
    it("then it loads that médico's own queue", async () => {
      // When
      const { result } = renderHook(() => useMedicQueue())

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(queueServiceMock.getMedicQueue).toHaveBeenCalledWith(MEDIC_ID, ACCESS_TOKEN)
      expect(result.current.queue).toEqual(ATTENDING_QUEUE)
    })
  })

  describe('when calling the next patient succeeds', () => {
    it('then it calls for its own queue, returns the called appointment and refetches', async () => {
      // Given
      queueServiceMock.callNextPatient.mockResolvedValue(CALLED_APPOINTMENT)
      const { result } = renderHook(() => useMedicQueue())
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      let calledAppointment: unknown
      await act(async () => {
        calledAppointment = await result.current.callNextPatient()
      })

      // Then
      expect(queueServiceMock.callNextPatient).toHaveBeenCalledWith(MEDIC_ID, ACCESS_TOKEN)
      expect(calledAppointment).toEqual(CALLED_APPOINTMENT)
      await waitFor(() => expect(queueServiceMock.getMedicQueue).toHaveBeenCalledTimes(2))
    })
  })

  describe('when calling the next patient fails because the médico is already attending', () => {
    it('then it exposes the error code and still refetches, since the screen was stale', async () => {
      // Given
      queueServiceMock.callNextPatient.mockRejectedValue({ code: MEDIC_ALREADY_ATTENDING_CODE, message: 'x', status: 409 })
      const { result } = renderHook(() => useMedicQueue())
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      await act(async () => {
        await result.current.callNextPatient()
      })

      // Then
      expect(result.current.actionError?.code).toBe(MEDIC_ALREADY_ATTENDING_CODE)
      await waitFor(() => expect(queueServiceMock.getMedicQueue).toHaveBeenCalledTimes(2))
    })
  })

  describe('when finishing the current consultation', () => {
    it('then it completes the appointment currently in progress', async () => {
      // Given
      queueServiceMock.completeAppointment.mockResolvedValue({ ...CALLED_APPOINTMENT, appointmentId: 'appointment-1' })
      const { result } = renderHook(() => useMedicQueue())
      await waitFor(() => expect(result.current.queue).not.toBeNull())

      // When
      await act(async () => {
        await result.current.completeCurrentConsultation()
      })

      // Then
      expect(queueServiceMock.completeAppointment).toHaveBeenCalledWith('appointment-1', ACCESS_TOKEN)
    })
  })

  describe('given 30 s pass', () => {
    it('then it re-reads the queue on its own', async () => {
      // Given
      vi.useFakeTimers()
      renderHook(() => useMedicQueue())
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(queueServiceMock.getMedicQueue).toHaveBeenCalledTimes(1)

      // When
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000)
      })

      // Then
      expect(queueServiceMock.getMedicQueue).toHaveBeenCalledTimes(2)
    })
  })
})
