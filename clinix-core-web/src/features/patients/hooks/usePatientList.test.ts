import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePatientList } from './usePatientList'

const { listPatientsMock, useAuthMock } = vi.hoisted(() => ({
  listPatientsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  patientsService: { listPatients: listPatientsMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

const ONE_PATIENT_PAGE = {
  items: [{ id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  totalPages: 1,
}

describe('usePatientList', () => {
  beforeEach(() => {
    listPatientsMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listPatientsMock.mockResolvedValue(EMPTY_PAGE)
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service', () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })

      // When
      renderHook(() => usePatientList())

      // Then
      expect(listPatientsMock).not.toHaveBeenCalled()
    })
  })

  describe('given the service resolves with a page of patients', () => {
    it('then it exposes the items and pagination metadata, and clears the loading state', async () => {
      // Given
      listPatientsMock.mockResolvedValue(ONE_PATIENT_PAGE)

      // When
      const { result } = renderHook(() => usePatientList())

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.patients).toEqual(ONE_PATIENT_PAGE.items)
      expect(result.current.totalPages).toBe(1)
      expect(listPatientsMock).toHaveBeenCalledWith({ search: '' }, 1, 20, 'fake-token')
    })
  })

  describe('given the service rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      listPatientsMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 })

      // When
      const { result } = renderHook(() => usePatientList())

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given the page is changed', () => {
    it('then it refetches with the new page', async () => {
      // Given
      const { result } = renderHook(() => usePatientList())
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.setPage(2)
      })

      // Then
      await waitFor(() => expect(listPatientsMock).toHaveBeenLastCalledWith({ search: '' }, 2, 20, 'fake-token'))
    })
  })

  describe('given refetch is called', () => {
    it('then it re-runs the current query', async () => {
      // Given
      const { result } = renderHook(() => usePatientList())
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.refetch()
      })

      // Then
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledTimes(2))
    })
  })

  describe('given the user types a search', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('then it waits for a pause in typing, then queries once with the final text from the first page', async () => {
      // Given
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const { result } = renderHook(() => usePatientList())
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledTimes(1))
      act(() => {
        result.current.setPage(2)
      })
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledTimes(2))

      // When
      act(() => {
        result.current.setSearchText('Ad')
      })
      act(() => {
        result.current.setSearchText('Ada')
      })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })

      // Then
      await waitFor(() => expect(listPatientsMock).toHaveBeenLastCalledWith({ search: 'Ada' }, 1, 20, 'fake-token'))
      expect(listPatientsMock).toHaveBeenCalledTimes(3)
      expect(result.current.searchText).toBe('Ada')
      expect(result.current.appliedSearch).toBe('Ada')
    })
  })
})
