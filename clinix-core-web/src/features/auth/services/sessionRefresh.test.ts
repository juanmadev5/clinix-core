import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refreshSessionOnce } from './sessionRefresh'

const { refreshMock } = vi.hoisted(() => ({ refreshMock: vi.fn() }))

vi.mock('./index', () => ({
  authService: { refresh: refreshMock },
}))

describe('refreshSessionOnce', () => {
  beforeEach(() => {
    refreshMock.mockReset()
  })

  describe('given authService.refresh() is still pending', () => {
    describe('when refreshSessionOnce is called twice before it resolves', () => {
      it('then authService.refresh is called exactly once and both callers get the same session', async () => {
        // Given
        let resolveRefresh: (session: unknown) => void = () => {}
        refreshMock.mockReturnValue(
          new Promise((resolve) => {
            resolveRefresh = resolve
          }),
        )
        const fakeSession = {
          user: { id: '1', email: 'medic@clinixcore.test', role: 'Medic' },
          accessToken: 'refreshed-token',
        }

        // When
        const firstCall = refreshSessionOnce()
        const secondCall = refreshSessionOnce()
        resolveRefresh(fakeSession)
        const [firstResult, secondResult] = await Promise.all([firstCall, secondCall])

        // Then
        expect(refreshMock).toHaveBeenCalledTimes(1)
        expect(firstResult).toEqual(fakeSession)
        expect(secondResult).toEqual(fakeSession)
      })
    })
  })

  describe('given authService.refresh() rejects', () => {
    describe('when refreshSessionOnce is called twice before it rejects', () => {
      it('then both callers resolve to null, not a thrown error', async () => {
        // Given
        let rejectRefresh: (error: unknown) => void = () => {}
        refreshMock.mockReturnValue(
          new Promise((_resolve, reject) => {
            rejectRefresh = reject
          }),
        )

        // When
        const firstCall = refreshSessionOnce()
        const secondCall = refreshSessionOnce()
        rejectRefresh({ code: 'REFRESH_TOKEN_INVALID', message: 'Invalid refresh token.', status: 401 })
        const [firstResult, secondResult] = await Promise.all([firstCall, secondCall])

        // Then
        expect(refreshMock).toHaveBeenCalledTimes(1)
        expect(firstResult).toBeNull()
        expect(secondResult).toBeNull()
      })
    })
  })
})
