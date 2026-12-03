import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCorridorList } from './useCorridorList'

const { listCorridorsMock, useAuthMock } = vi.hoisted(() => ({
  listCorridorsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({ corridorsService: { listCorridors: listCorridorsMock } }))
vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const CORRIDOR_PAGE = {
  items: [{ id: 'corridor-1', name: 'Pasillo A' }],
  page: 1,
  pageSize: 20,
  totalCount: 21,
  totalPages: 2,
}

describe('useCorridorList', () => {
  beforeEach(() => {
    listCorridorsMock.mockReset()
    listCorridorsMock.mockResolvedValue(CORRIDOR_PAGE)
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves a page', () => {
    it('then it exposes the corridors and the pagination state', async () => {
      // When
      const { result } = renderHook(() => useCorridorList())

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(listCorridorsMock).toHaveBeenCalledWith(1, 20, 'fake-token')
      expect(result.current.items).toEqual(CORRIDOR_PAGE.items)
      expect(result.current.totalPages).toBe(2)
    })
  })

  describe('when the page changes', () => {
    it('then it fetches that page', async () => {
      // Given
      const { result } = renderHook(() => useCorridorList())
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      act(() => result.current.setPage(2))

      // Then
      await waitFor(() => expect(listCorridorsMock).toHaveBeenLastCalledWith(2, 20, 'fake-token'))
    })
  })

  describe('given the service rejects', () => {
    it('then it exposes the error', async () => {
      // Given
      listCorridorsMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'x', status: 500 })

      // When
      const { result } = renderHook(() => useCorridorList())

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
    })
  })
})
