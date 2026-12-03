import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePatient } from './usePatient'

const { getPatientMock, useAuthMock } = vi.hoisted(() => ({
  getPatientMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  patientsService: { getPatient: getPatientMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT = { id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }

describe('usePatient', () => {
  beforeEach(() => {
    getPatientMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the caller already holds the patient', () => {
    it('then it returns it right away and never fetches', () => {
      // When
      const { result } = renderHook(() => usePatient(PATIENT.id, PATIENT))

      // Then
      expect(result.current).toEqual({ patient: PATIENT, isLoading: false, loadError: null })
      expect(getPatientMock).not.toHaveBeenCalled()
    })
  })

  describe('given the caller does not hold the patient', () => {
    it('then it reports loading, fetches by id, and exposes the loaded patient', async () => {
      // Given
      getPatientMock.mockResolvedValue(PATIENT)

      // When
      const { result } = renderHook(() => usePatient(PATIENT.id, undefined))

      // Then
      expect(result.current.isLoading).toBe(true)
      await waitFor(() => expect(result.current.patient).toEqual(PATIENT))
      expect(result.current.isLoading).toBe(false)
      expect(getPatientMock).toHaveBeenCalledWith(PATIENT.id, 'fake-token')
    })
  })

  describe('given the fetch is rejected', () => {
    it('then it exposes the AppError and stops loading', async () => {
      // Given
      getPatientMock.mockRejectedValue({ code: 'PATIENT_NOT_FOUND', message: 'Not found.', status: 404 })

      // When
      const { result } = renderHook(() => usePatient(PATIENT.id, undefined))

      // Then
      await waitFor(() => expect(result.current.loadError?.code).toBe('PATIENT_NOT_FOUND'))
      expect(result.current.isLoading).toBe(false)
      expect(result.current.patient).toBeNull()
    })
  })
})
