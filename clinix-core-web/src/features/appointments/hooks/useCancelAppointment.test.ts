import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCancelAppointment } from './useCancelAppointment'

const { cancelAppointmentMock, useAuthMock } = vi.hoisted(() => ({
  cancelAppointmentMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { cancelAppointment: cancelAppointmentMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

describe('useCancelAppointment', () => {
  beforeEach(() => {
    cancelAppointmentMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the cancelled appointment', () => {
    it('then it returns the appointment and clears the cancelling state', async () => {
      // Given
      const cancelledAppointment = { id: 'appointment-1', status: 'cancelled' }
      cancelAppointmentMock.mockResolvedValue(cancelledAppointment)
      const { result } = renderHook(() => useCancelAppointment())

      // When
      let returnedAppointment: unknown
      await act(async () => {
        returnedAppointment = await result.current.cancelAppointment('appointment-1')
      })

      // Then
      expect(returnedAppointment).toEqual(cancelledAppointment)
      expect(result.current.isCancelling).toBe(false)
      expect(result.current.cancelError).toBeNull()
    })
  })

  describe('given the service rejects with APPOINTMENT_ALREADY_CANCELLED', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'APPOINTMENT_ALREADY_CANCELLED', message: 'Already cancelled.', status: 409 }
      cancelAppointmentMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useCancelAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.cancelAppointment('appointment-1')
      })

      // Then
      expect(returnedAppointment).toBeNull()
      await waitFor(() => expect(result.current.cancelError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useCancelAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.cancelAppointment('appointment-1')
      })

      // Then
      expect(returnedAppointment).toBeNull()
      expect(cancelAppointmentMock).not.toHaveBeenCalled()
    })
  })
})
