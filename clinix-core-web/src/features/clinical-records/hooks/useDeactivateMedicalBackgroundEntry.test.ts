import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UNKNOWN_ERROR_CODE } from '../../../shared/errors/errorCodes'
import { MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE } from '../services/clinicalRecordErrorCodes'
import { useDeactivateMedicalBackgroundEntry } from './useDeactivateMedicalBackgroundEntry'

const { deactivateMedicalBackgroundEntryMock, useAuthMock } = vi.hoisted(() => ({
  deactivateMedicalBackgroundEntryMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { deactivateMedicalBackgroundEntry: deactivateMedicalBackgroundEntryMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = 'patient-1'

describe('useDeactivateMedicalBackgroundEntry', () => {
  beforeEach(() => {
    deactivateMedicalBackgroundEntryMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the now-inactive entry', () => {
    it('then it returns the entry, reports the change, and clears the deactivating state', async () => {
      // Given
      const deactivatedEntry = {
        id: 'entry-1',
        patientId: PATIENT_ID,
        type: 'allergy',
        description: 'Penicillin allergy',
        authorId: 'author-1',
        createdAt: '2026-01-01T10:00:00Z',
        isActive: false,
      }
      deactivateMedicalBackgroundEntryMock.mockResolvedValue(deactivatedEntry)
      const onEntryChanged = vi.fn()
      const { result } = renderHook(() => useDeactivateMedicalBackgroundEntry(PATIENT_ID, onEntryChanged))

      // When
      let returnedEntry: unknown
      await act(async () => {
        returnedEntry = await result.current.deactivateEntry('entry-1')
      })

      // Then
      expect(returnedEntry).toEqual(deactivatedEntry)
      expect(deactivateMedicalBackgroundEntryMock).toHaveBeenCalledWith(PATIENT_ID, 'entry-1', 'fake-token')
      expect(onEntryChanged).toHaveBeenCalledTimes(1)
      await waitFor(() => expect(result.current.deactivatingEntryId).toBeNull())
    })
  })

  describe('given the backend rejects because the entry is already deactivated', () => {
    it('then it returns null, surfaces that exact AppError, and still reports the change so the stale row refreshes', async () => {
      // Given
      deactivateMedicalBackgroundEntryMock.mockRejectedValue({
        code: MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE,
        message: 'Already deactivated.',
        status: 409,
      })
      const onEntryChanged = vi.fn()
      const { result } = renderHook(() => useDeactivateMedicalBackgroundEntry(PATIENT_ID, onEntryChanged))

      // When
      let returnedEntry: unknown = 'not-yet-set'
      await act(async () => {
        returnedEntry = await result.current.deactivateEntry('entry-1')
      })

      // Then
      expect(returnedEntry).toBeNull()
      await waitFor(() =>
        expect(result.current.deactivateError?.code).toBe(MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE),
      )
      expect(onEntryChanged).toHaveBeenCalledTimes(1)
    })
  })

  describe('given the backend rejects with any other error', () => {
    it('then it surfaces the error without reporting a change, since the list on screen is still accurate', async () => {
      // Given
      deactivateMedicalBackgroundEntryMock.mockRejectedValue({ code: UNKNOWN_ERROR_CODE, message: 'Boom.', status: 500 })
      const onEntryChanged = vi.fn()
      const { result } = renderHook(() => useDeactivateMedicalBackgroundEntry(PATIENT_ID, onEntryChanged))

      // When
      await act(async () => {
        await result.current.deactivateEntry('entry-1')
      })

      // Then
      await waitFor(() => expect(result.current.deactivateError?.code).toBe(UNKNOWN_ERROR_CODE))
      expect(onEntryChanged).not.toHaveBeenCalled()
    })
  })
})
