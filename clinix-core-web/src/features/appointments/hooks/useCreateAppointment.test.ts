import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateAppointment } from './useCreateAppointment'

const { createAppointmentMock, useAuthMock } = vi.hoisted(() => ({
  createAppointmentMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { createAppointment: createAppointmentMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const BOOKING_INPUT = {
  patientId: 'patient-1',
  medicId: 'medic-1',
  specialtyId: 'specialty-1',
  date: '2026-03-10',
  startTime: '09:00:00',
}

describe('useCreateAppointment', () => {
  beforeEach(() => {
    createAppointmentMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the booked appointment', () => {
    it('then it returns the appointment and clears the creating state', async () => {
      // Given
      const bookedAppointment = { id: 'appointment-1', ...BOOKING_INPUT, endTime: '09:30:00', status: 'scheduled' }
      createAppointmentMock.mockResolvedValue(bookedAppointment)
      const { result } = renderHook(() => useCreateAppointment())

      // When
      let returnedAppointment: unknown
      await act(async () => {
        returnedAppointment = await result.current.createAppointment(BOOKING_INPUT)
      })

      // Then
      expect(returnedAppointment).toEqual(bookedAppointment)
      expect(result.current.isCreating).toBe(false)
      expect(result.current.createError).toBeNull()
    })
  })

  describe('given the service rejects with APPOINTMENT_SLOT_UNAVAILABLE', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'APPOINTMENT_SLOT_UNAVAILABLE', message: 'Slot no longer available.', status: 409 }
      createAppointmentMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useCreateAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.createAppointment(BOOKING_INPUT)
      })

      // Then
      expect(returnedAppointment).toBeNull()
      await waitFor(() => expect(result.current.createError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useCreateAppointment())

      // When
      let returnedAppointment: unknown = 'not-yet-set'
      await act(async () => {
        returnedAppointment = await result.current.createAppointment(BOOKING_INPUT)
      })

      // Then
      expect(returnedAppointment).toBeNull()
      expect(createAppointmentMock).not.toHaveBeenCalled()
    })
  })
})
