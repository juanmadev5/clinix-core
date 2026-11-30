import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreatePatient } from './useCreatePatient'

const { createPatientMock, useAuthMock } = vi.hoisted(() => ({
  createPatientMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  patientsService: { createPatient: createPatientMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_INPUT = { fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: '' }

describe('useCreatePatient', () => {
  beforeEach(() => {
    createPatientMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the registered patient', () => {
    it('then it returns the patient and clears the creating state', async () => {
      // Given
      const createdPatient = { id: 'patient-1', ...PATIENT_INPUT, phone: null }
      createPatientMock.mockResolvedValue(createdPatient)
      const { result } = renderHook(() => useCreatePatient())

      // When
      let returnedPatient: unknown
      await act(async () => {
        returnedPatient = await result.current.createPatient(PATIENT_INPUT)
      })

      // Then
      expect(returnedPatient).toEqual(createdPatient)
      expect(result.current.isCreating).toBe(false)
      expect(result.current.createError).toBeNull()
    })
  })

  describe('given the service rejects with an AppError', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'PATIENT_DOCUMENT_ID_ALREADY_REGISTERED', message: 'Already registered.', status: 409 }
      createPatientMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useCreatePatient())

      // When
      let returnedPatient: unknown = 'not-yet-set'
      await act(async () => {
        returnedPatient = await result.current.createPatient(PATIENT_INPUT)
      })

      // Then
      expect(returnedPatient).toBeNull()
      await waitFor(() => expect(result.current.createError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useCreatePatient())

      // When
      let returnedPatient: unknown = 'not-yet-set'
      await act(async () => {
        returnedPatient = await result.current.createPatient(PATIENT_INPUT)
      })

      // Then
      expect(returnedPatient).toBeNull()
      expect(createPatientMock).not.toHaveBeenCalled()
    })
  })
})
