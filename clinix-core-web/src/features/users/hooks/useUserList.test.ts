import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUserList } from './useUserList'

const { listUsersMock, useAuthMock } = vi.hoisted(() => ({
  listUsersMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  usersService: { listUsers: listUsersMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

const ONE_ACCOUNT_PAGE = {
  items: [
    { id: 'user-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@clinixcore.test', role: 'Medic', isActive: true },
  ],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  totalPages: 1,
}

describe('useUserList', () => {
  beforeEach(() => {
    listUsersMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listUsersMock.mockResolvedValue(EMPTY_PAGE)
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service', () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })

      // When
      renderHook(() => useUserList())

      // Then
      expect(listUsersMock).not.toHaveBeenCalled()
    })
  })

  describe('given the service resolves with a page of accounts', () => {
    it('then it exposes the items and pagination metadata, and clears the loading state', async () => {
      // Given
      listUsersMock.mockResolvedValue(ONE_ACCOUNT_PAGE)

      // When
      const { result } = renderHook(() => useUserList())

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.accounts).toEqual(ONE_ACCOUNT_PAGE.items)
      expect(result.current.totalPages).toBe(1)
      expect(result.current.totalCount).toBe(1)
      expect(listUsersMock).toHaveBeenCalledWith({ role: undefined, isActive: undefined }, 1, 20, 'fake-token')
    })
  })

  describe('given the service rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      listUsersMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 })

      // When
      const { result } = renderHook(() => useUserList())

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given the page is changed', () => {
    it('then it refetches with the new page', async () => {
      // Given
      const { result } = renderHook(() => useUserList())
      await waitFor(() => expect(listUsersMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.setPage(2)
      })

      // Then
      await waitFor(() => expect(listUsersMock).toHaveBeenLastCalledWith({ role: undefined, isActive: undefined }, 2, 20, 'fake-token'))
    })
  })

  describe('given the role filter is changed while on a later page', () => {
    it('then it resets back to the first page and refetches with the new filter', async () => {
      // Given
      const { result } = renderHook(() => useUserList())
      await waitFor(() => expect(listUsersMock).toHaveBeenCalledTimes(1))
      act(() => {
        result.current.setPage(2)
      })
      await waitFor(() => expect(result.current.page).toBe(2))

      // When
      act(() => {
        result.current.setRoleFilter('Medic')
      })

      // Then
      await waitFor(() => expect(result.current.page).toBe(1))
      expect(listUsersMock).toHaveBeenLastCalledWith({ role: 'Medic', isActive: undefined }, 1, 20, 'fake-token')
    })
  })

  describe('given refetch is called', () => {
    it('then it re-runs the current query', async () => {
      // Given
      const { result } = renderHook(() => useUserList())
      await waitFor(() => expect(listUsersMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.refetch()
      })

      // Then
      await waitFor(() => expect(listUsersMock).toHaveBeenCalledTimes(2))
    })
  })
})
