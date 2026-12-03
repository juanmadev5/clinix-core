import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePatientLookup } from './usePatientLookup'

const { lookupPatientMock } = vi.hoisted(() => ({ lookupPatientMock: vi.fn() }))

vi.mock('../services', () => ({
  patientAccessService: { lookupPatient: lookupPatientMock },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

const ADA = { patientId: 'patient-1', fullName: 'Ada Lovelace' }

describe('usePatientLookup', () => {
  beforeEach(() => {
    lookupPatientMock.mockReset()
  })

  describe('given a document id that matches a patient', () => {
    it('then it exposes that patient', async () => {
      // Given
      lookupPatientMock.mockResolvedValue(ADA)
      const { result } = renderHook(() => usePatientLookup())

      // When
      await act(async () => {
        await result.current.lookup('DNI-123')
      })

      // Then
      expect(lookupPatientMock).toHaveBeenCalledWith('DNI-123', 'fake-token')
      expect(result.current.patient).toEqual(ADA)
      expect(result.current.isLookingUp).toBe(false)
    })
  })

  describe('given a patient was found and a later lookup misses', () => {
    it('then the previous patient is dropped so its grants can never show under the new search', async () => {
      // Given
      lookupPatientMock.mockResolvedValueOnce(ADA)
      const { result } = renderHook(() => usePatientLookup())
      await act(async () => {
        await result.current.lookup('DNI-123')
      })
      lookupPatientMock.mockRejectedValueOnce({ code: 'PATIENT_NOT_FOUND', message: 'Not found.', status: 404 })

      // When
      await act(async () => {
        await result.current.lookup('DNI-999')
      })

      // Then
      expect(result.current.patient).toBeNull()
      expect(result.current.lookupError?.code).toBe('PATIENT_NOT_FOUND')
    })
  })

  describe('given clear is called after a lookup', () => {
    it('then both the patient and any error are reset', async () => {
      // Given
      lookupPatientMock.mockResolvedValue(ADA)
      const { result } = renderHook(() => usePatientLookup())
      await act(async () => {
        await result.current.lookup('DNI-123')
      })

      // When
      act(() => {
        result.current.clear()
      })

      // Then
      expect(result.current.patient).toBeNull()
      expect(result.current.lookupError).toBeNull()
    })
  })
})
