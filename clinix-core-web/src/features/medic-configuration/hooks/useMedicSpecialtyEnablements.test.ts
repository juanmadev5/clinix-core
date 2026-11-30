import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMedicSpecialtyEnablements } from './useMedicSpecialtyEnablements'

const { getSpecialtyEnablementsMock, replaceSpecialtyEnablementsMock, useAuthMock } = vi.hoisted(() => ({
  getSpecialtyEnablementsMock: vi.fn(),
  replaceSpecialtyEnablementsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  medicConfigurationService: {
    getSpecialtyEnablements: getSpecialtyEnablementsMock,
    replaceSpecialtyEnablements: replaceSpecialtyEnablementsMock,
  },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const MEDIC_ID = 'medic-1'
const STORED_ENABLEMENTS = [{ specialtyId: 'specialty-1', specialtyName: 'Cardiología', consultationDurationMinutes: 30 }]

describe('useMedicSpecialtyEnablements', () => {
  beforeEach(() => {
    getSpecialtyEnablementsMock.mockReset()
    replaceSpecialtyEnablementsMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    getSpecialtyEnablementsMock.mockResolvedValue(STORED_ENABLEMENTS)
  })

  describe('given no médico has been selected yet (medicId is null)', () => {
    it('then it never calls the service', () => {
      // Given / When
      renderHook(() => useMedicSpecialtyEnablements(null))

      // Then
      expect(getSpecialtyEnablementsMock).not.toHaveBeenCalled()
    })
  })

  describe('given a médico id', () => {
    it('then it loads that médico\'s current specialty enablements', async () => {
      // Given / When
      const { result } = renderHook(() => useMedicSpecialtyEnablements(MEDIC_ID))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.enablements).toEqual(STORED_ENABLEMENTS)
      expect(getSpecialtyEnablementsMock).toHaveBeenCalledWith(MEDIC_ID, 'fake-token')
    })
  })

  describe('given saveEnablements is called with a new set of enablements', () => {
    it('then it replaces the enablements and updates the exposed list', async () => {
      // Given
      const newEnablements = [{ specialtyId: 'specialty-2', specialtyName: 'Pediatría', consultationDurationMinutes: 20 }]
      replaceSpecialtyEnablementsMock.mockResolvedValue(newEnablements)
      const { result } = renderHook(() => useMedicSpecialtyEnablements(MEDIC_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      let savedEnablements: unknown
      await act(async () => {
        savedEnablements = await result.current.saveEnablements([
          { specialtyId: 'specialty-2', consultationDurationMinutes: 20 },
        ])
      })

      // Then
      expect(replaceSpecialtyEnablementsMock).toHaveBeenCalledWith(
        MEDIC_ID,
        [{ specialtyId: 'specialty-2', consultationDurationMinutes: 20 }],
        'fake-token',
      )
      expect(savedEnablements).toEqual(newEnablements)
      expect(result.current.enablements).toEqual(newEnablements)
      expect(result.current.isSaving).toBe(false)
    })
  })

  describe('given saveEnablements fails with UNKNOWN_SPECIALTY', () => {
    it('then it surfaces the AppError without changing the previously loaded enablements', async () => {
      // Given
      replaceSpecialtyEnablementsMock.mockRejectedValue({ code: 'UNKNOWN_SPECIALTY', message: 'Unknown.', status: 400 })
      const { result } = renderHook(() => useMedicSpecialtyEnablements(MEDIC_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      let savedEnablements: unknown = 'not-yet-set'
      await act(async () => {
        savedEnablements = await result.current.saveEnablements([])
      })

      // Then
      expect(savedEnablements).toBeNull()
      expect(result.current.saveError?.code).toBe('UNKNOWN_SPECIALTY')
      expect(result.current.enablements).toEqual(STORED_ENABLEMENTS)
    })
  })
})
