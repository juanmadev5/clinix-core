import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useRescheduleAppointment } from './useRescheduleAppointment'

const { rescheduleAppointmentMock, useAuthMock } = vi.hoisted(() => ({
  rescheduleAppointmentMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { rescheduleAppointment: rescheduleAppointmentMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const RESCHEDULE_INPUT = { date: '2026-03-15', startTime: '10:00:00' }

describe('useRescheduleAppointment', () => {
  beforeEach(() => {
    rescheduleAppointmentMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the rescheduled appointment', () => {
    it('then it returns the appointment and clears the rescheduling state', async () => {
      // Given
      const rescheduledAppointment = { id: 'appointment-1', ...RESCHEDULE_INPUT, status: 'scheduled' }
      rescheduleAppointmentMock.mockResolvedValue(rescheduledAppointment)
      const { result } = renderHook(() => useRescheduleAppointment())

      // When
      let returnedAppointment: unknown
      await act(async () => {
        returnedAppointment = await result.current.rescheduleAppointment('appointment-1', RESCHEDULE_INPUT)
      })

      // Then
      expect(returnedAppointment).toEqual(rescheduledAppointment)
      expect(result.current.isRescheduling).toBe(false)
      expect(result.current.rescheduleError).toBeNull()
    })
  })

  describe('given the service rejects with APPOINTMENT_SLOT_UNAVAILABLE', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'APPOINTMENT_SLOT_UNAVAILABLE', message: 'Slot no longer available.', status: 409 }
      rescheduleAppointmentMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useRescheduleAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.rescheduleAppointment('appointment-1', RESCHEDULE_INPUT)
      })

      // Then
      expect(returnedAppointment).toBeNull()
      await waitFor(() => expect(result.current.rescheduleError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useRescheduleAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.rescheduleAppointment('appointment-1', RESCHEDULE_INPUT)
      })

      // Then
      expect(returnedAppointment).toBeNull()
      expect(rescheduleAppointmentMock).not.toHaveBeenCalled()
    })
  })
})
