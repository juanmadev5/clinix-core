import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMedicalBackgroundEntryList } from './useMedicalBackgroundEntryList'

const { listMedicalBackgroundEntriesMock, useAuthMock } = vi.hoisted(() => ({
  listMedicalBackgroundEntriesMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { listMedicalBackgroundEntries: listMedicalBackgroundEntriesMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = 'patient-1'
const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

const ONE_ENTRY_PAGE = {
  items: [
    {
      id: 'entry-1',
      patientId: PATIENT_ID,
      type: 'allergy',
      description: 'Penicillin allergy',
      authorId: 'author-1',
      createdAt: '2026-01-01T10:00:00Z',
      isActive: true,
    },
  ],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  totalPages: 1,
}

describe('useMedicalBackgroundEntryList', () => {
  beforeEach(() => {
    listMedicalBackgroundEntriesMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listMedicalBackgroundEntriesMock.mockResolvedValue(EMPTY_PAGE)
  })

  describe('given the hook first renders', () => {
    it('then it fetches active-only entries by default', async () => {
      // When
      renderHook(() => useMedicalBackgroundEntryList(PATIENT_ID))

      // Then
      await waitFor(() =>
        expect(listMedicalBackgroundEntriesMock).toHaveBeenCalledWith(PATIENT_ID, false, 1, 20, 'fake-token'),
      )
    })
  })

  describe('given the service resolves with a page of entries', () => {
    it('then it exposes the items and pagination metadata, and clears the loading state', async () => {
      // Given
      listMedicalBackgroundEntriesMock.mockResolvedValue(ONE_ENTRY_PAGE)

      // When
      const { result } = renderHook(() => useMedicalBackgroundEntryList(PATIENT_ID))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.entries).toEqual(ONE_ENTRY_PAGE.items)
      expect(result.current.totalPages).toBe(1)
    })
  })

  describe('given includeInactive is toggled on', () => {
    it('then it refetches with include_inactive=true and resets back to the first page', async () => {
      // Given
      const { result } = renderHook(() => useMedicalBackgroundEntryList(PATIENT_ID))
      await waitFor(() => expect(listMedicalBackgroundEntriesMock).toHaveBeenCalledTimes(1))
      act(() => {
        result.current.setPage(2)
      })
      await waitFor(() => expect(listMedicalBackgroundEntriesMock).toHaveBeenLastCalledWith(PATIENT_ID, false, 2, 20, 'fake-token'))

      // When
      act(() => {
        result.current.setIncludeInactive(true)
      })

      // Then
      await waitFor(() =>
        expect(listMedicalBackgroundEntriesMock).toHaveBeenLastCalledWith(PATIENT_ID, true, 1, 20, 'fake-token'),
      )
      expect(result.current.page).toBe(1)
    })
  })

  describe('given the service rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      listMedicalBackgroundEntriesMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 })

      // When
      const { result } = renderHook(() => useMedicalBackgroundEntryList(PATIENT_ID))

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
      expect(result.current.isLoading).toBe(false)
    })
  })
})
