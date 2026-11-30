import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSpecialtyList } from './useSpecialtyList'

const { listSpecialtiesMock, useAuthMock } = vi.hoisted(() => ({
  listSpecialtiesMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  specialtiesService: { listSpecialties: listSpecialtiesMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

const ONE_SPECIALTY_PAGE = {
  items: [{ id: 'specialty-1', name: 'Cardiología' }],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  totalPages: 1,
}

describe('useSpecialtyList', () => {
  beforeEach(() => {
    listSpecialtiesMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listSpecialtiesMock.mockResolvedValue(EMPTY_PAGE)
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service', () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })

      // When
      renderHook(() => useSpecialtyList())

      // Then
      expect(listSpecialtiesMock).not.toHaveBeenCalled()
    })
  })

  describe('given the service resolves with a page of specialties', () => {
    it('then it exposes the items and pagination metadata, and clears the loading state', async () => {
      // Given
      listSpecialtiesMock.mockResolvedValue(ONE_SPECIALTY_PAGE)

      // When
      const { result } = renderHook(() => useSpecialtyList())

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.specialties).toEqual(ONE_SPECIALTY_PAGE.items)
      expect(result.current.totalPages).toBe(1)
      expect(listSpecialtiesMock).toHaveBeenCalledWith(1, 20, 'fake-token')
    })
  })

  describe('given the service rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      listSpecialtiesMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 })

      // When
      const { result } = renderHook(() => useSpecialtyList())

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given the page is changed', () => {
    it('then it refetches with the new page', async () => {
      // Given
      const { result } = renderHook(() => useSpecialtyList())
      await waitFor(() => expect(listSpecialtiesMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.setPage(2)
      })

      // Then
      await waitFor(() => expect(listSpecialtiesMock).toHaveBeenLastCalledWith(2, 20, 'fake-token'))
    })
  })

  describe('given refetch is called', () => {
    it('then it re-runs the current query', async () => {
      // Given
      const { result } = renderHook(() => useSpecialtyList())
      await waitFor(() => expect(listSpecialtiesMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.refetch()
      })

      // Then
      await waitFor(() => expect(listSpecialtiesMock).toHaveBeenCalledTimes(2))
    })
  })
})
