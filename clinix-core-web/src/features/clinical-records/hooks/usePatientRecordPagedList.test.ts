import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PagedResult } from '../../../shared/api/pagedResponse'
import { usePatientRecordPagedList } from './usePatientRecordPagedList'

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

interface FakeRecord {
  id: string
}

function pageOf(ids: string[], page: number): PagedResult<FakeRecord> {
  return { items: ids.map((id) => ({ id })), page, pageSize: 20, totalCount: 45, totalPages: 3 }
}

describe('usePatientRecordPagedList', () => {
  const fetchPage = vi.fn<(page: number, pageSize: number, accessToken: string) => Promise<PagedResult<FakeRecord>>>()

  beforeEach(() => {
    fetchPage.mockReset()
    fetchPage.mockImplementation((page) => Promise.resolve(pageOf([`record-on-page-${page}`], page)))
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the hook first renders', () => {
    it('then it fetches the first page and exposes its items and pagination metadata', async () => {
      // When
      const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(fetchPage).toHaveBeenCalledWith(1, 20, 'fake-token')
      expect(result.current.items).toEqual([{ id: 'record-on-page-1' }])
      expect(result.current.page).toBe(1)
      expect(result.current.totalPages).toBe(3)
      expect(result.current.listError).toBeNull()
    })
  })

  describe('given fetchPage rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      fetchPage.mockRejectedValue({ code: 'PATIENT_NOT_FOUND', message: 'Not found.', status: 404 })

      // When
      const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('PATIENT_NOT_FOUND'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given the user is on a later page', () => {
    describe('when refetch is called', () => {
      it('then it re-runs the query on that same page', async () => {
        // Given
        const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))
        act(() => result.current.setPage(2))
        await waitFor(() => expect(fetchPage).toHaveBeenLastCalledWith(2, 20, 'fake-token'))
        const callsBeforeRefetch = fetchPage.mock.calls.length

        // When
        act(() => result.current.refetch())

        // Then
        await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(callsBeforeRefetch + 1))
        expect(fetchPage).toHaveBeenLastCalledWith(2, 20, 'fake-token')
        expect(result.current.page).toBe(2)
      })
    })

    describe('when refetchFromFirstPage is called', () => {
      it('then it goes back to page 1 and fetches it exactly once', async () => {
        // Given
        const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))
        act(() => result.current.setPage(2))
        await waitFor(() => expect(result.current.items).toEqual([{ id: 'record-on-page-2' }]))
        const callsBeforeReset = fetchPage.mock.calls.length

        // When
        act(() => result.current.refetchFromFirstPage())

        // Then
        await waitFor(() => expect(result.current.items).toEqual([{ id: 'record-on-page-1' }]))
        expect(result.current.page).toBe(1)
        expect(fetchPage).toHaveBeenCalledTimes(callsBeforeReset + 1)
        expect(fetchPage).toHaveBeenLastCalledWith(1, 20, 'fake-token')
      })
    })
  })

  describe('given the user is already on page 1', () => {
    describe('when refetchFromFirstPage is called', () => {
      it('then it still re-runs the query', async () => {
        // Given
        const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))
        await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1))

        // When
        act(() => result.current.refetchFromFirstPage())

        // Then
        await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2))
        expect(fetchPage).toHaveBeenLastCalledWith(1, 20, 'fake-token')
      })
    })
  })

  describe('given an older request resolves after a newer one', () => {
    it('then it keeps the newer response and drops the stale one', async () => {
      // Given
      let resolveFirstPage: (page: PagedResult<FakeRecord>) => void = () => {}
      fetchPage.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstPage = resolve
          }),
      )
      const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))
      act(() => result.current.setPage(2))
      await waitFor(() => expect(result.current.items).toEqual([{ id: 'record-on-page-2' }]))

      // When
      await act(async () => {
        resolveFirstPage(pageOf(['stale-record'], 1))
      })

      // Then
      expect(result.current.items).toEqual([{ id: 'record-on-page-2' }])
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls fetchPage', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })

      // When
      const { result } = renderHook(() => usePatientRecordPagedList(fetchPage))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(fetchPage).not.toHaveBeenCalled()
    })
  })
})
