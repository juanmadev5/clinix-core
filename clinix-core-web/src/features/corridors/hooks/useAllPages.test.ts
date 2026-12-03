import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAllPages } from './useAllPages'

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }))

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

function buildPage(page: number, items: string[], totalPages: number) {
  return { items, page, pageSize: 2, totalCount: totalPages * 2, totalPages }
}

describe('useAllPages', () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given an endpoint with three pages', () => {
    it('then it fetches every page in order and exposes all items together', async () => {
      // Given
      const fetchPage = vi.fn((page: number) =>
        Promise.resolve(buildPage(page, [`item-${String(page)}a`, `item-${String(page)}b`], 3)),
      )

      // When
      const { result } = renderHook(() => useAllPages(fetchPage))

      // Then
      await waitFor(() => expect(result.current.items).toHaveLength(6))
      expect(fetchPage.mock.calls.map(([page]) => page)).toEqual([1, 2, 3])
      expect(result.current.items[0]).toBe('item-1a')
      expect(result.current.items[5]).toBe('item-3b')
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given it is disabled', () => {
    it('then it fetches nothing', () => {
      // Given
      const fetchPage = vi.fn()

      // When
      renderHook(() => useAllPages(fetchPage, false))

      // Then
      expect(fetchPage).not.toHaveBeenCalled()
    })
  })

  describe('given a page fails to load', () => {
    it('then it exposes the error', async () => {
      // Given
      const fetchPage = vi.fn().mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'x', status: 500 })

      // When
      const { result } = renderHook(() => useAllPages(fetchPage))

      // Then
      await waitFor(() => expect(result.current.loadError?.code).toBe('UNKNOWN_ERROR'))
    })
  })
})
