import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from '../../../shared/api/httpClient'
import type { Role } from '../types/auth.types'
import { useAuthStore } from './authStore'
import { useSessionLifecycle } from './useSessionLifecycle'

const { refreshSessionOnceMock } = vi.hoisted(() => ({ refreshSessionOnceMock: vi.fn() }))

vi.mock('../services/sessionRefresh', () => ({
  refreshSessionOnce: refreshSessionOnceMock,
}))

// Matches useSessionLifecycle's own buffer - the point a scheduled proactive refresh fires
// relative to the token's own `exp`.
const PROACTIVE_REFRESH_BUFFER_MS = 60_000
const FAKE_ROLE: Role = 'Medic'

// Unsigned JWT carrying only the `exp` claim useSessionLifecycle actually reads, at a given
// number of seconds from "now" on the active (possibly faked) clock.
function buildAccessTokenExpiringIn(expiresInSeconds: number): string {
  const base64UrlEncode = (value: string) => btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const header = base64UrlEncode(JSON.stringify({ alg: 'none', typ: 'JWT' }))
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds
  const payload = base64UrlEncode(JSON.stringify({ email: 'medic@clinixcore.test', role: FAKE_ROLE, nameid: '1', exp }))
  return `${header}.${payload}.fake-signature`
}

// Flushes the hook's mount-time `refreshSessionOnce().then(...)` chain - awaiting the exact same
// promise the hook's effect already attached its own `.then()` to guarantees that callback runs
// first, since promise subscribers settle in attachment order.
async function flushMountTimeRestore(): Promise<void> {
  await act(async () => {
    await refreshSessionOnceMock.mock.results[0]!.value
  })
}

describe('useSessionLifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    refreshSessionOnceMock.mockReset()
    useAuthStore.getState().clearSession()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given refreshSessionOnce resolves with a session on mount', () => {
    describe('when the hook mounts', () => {
      it('then isRestoringSession goes true then false and the store ends up with that session', async () => {
        // Given
        const session = {
          user: { id: '1', email: 'medic@clinixcore.test', role: FAKE_ROLE },
          accessToken: buildAccessTokenExpiringIn(900),
        }
        refreshSessionOnceMock.mockResolvedValue(session)

        // When
        const { result } = renderHook(() => useSessionLifecycle())

        // Then
        expect(result.current.isRestoringSession).toBe(true)
        await flushMountTimeRestore()
        expect(result.current.isRestoringSession).toBe(false)
        expect(useAuthStore.getState().user).toEqual(session.user)
        expect(useAuthStore.getState().accessToken).toBe(session.accessToken)
      })
    })
  })

  describe('given refreshSessionOnce resolves to null on mount', () => {
    describe('when the hook mounts', () => {
      it('then isRestoringSession goes true then false, the store stays empty, and nothing throws', async () => {
        // Given
        refreshSessionOnceMock.mockResolvedValue(null)

        // When
        const { result } = renderHook(() => useSessionLifecycle())

        // Then
        await flushMountTimeRestore()
        expect(result.current.isRestoringSession).toBe(false)
        expect(useAuthStore.getState().user).toBeNull()
        expect(useAuthStore.getState().accessToken).toBeNull()
      })
    })
  })

  describe('given a session is active and the scheduled proactive-refresh point is reached', () => {
    describe('when timers advance past that point', () => {
      it('then refreshSessionOnce is called again', async () => {
        // Given
        refreshSessionOnceMock.mockResolvedValue(null)
        const expiresInSeconds = 120
        useAuthStore.getState().setSession({
          user: { id: '1', email: 'medic@clinixcore.test', role: FAKE_ROLE },
          accessToken: buildAccessTokenExpiringIn(expiresInSeconds),
          mustChangePassword: false,
        })
        renderHook(() => useSessionLifecycle())
        await flushMountTimeRestore()
        expect(refreshSessionOnceMock).toHaveBeenCalledTimes(1)

        // When
        await act(async () => {
          await vi.advanceTimersByTimeAsync(expiresInSeconds * 1000 - PROACTIVE_REFRESH_BUFFER_MS)
        })

        // Then
        expect(refreshSessionOnceMock).toHaveBeenCalledTimes(2)
      })
    })
  })

  describe('given the scheduled proactive refresh resolves to null', () => {
    describe('when it fires', () => {
      it("then the store's session gets cleared", async () => {
        // Given
        refreshSessionOnceMock.mockResolvedValue(null)
        const expiresInSeconds = 120
        useAuthStore.getState().setSession({
          user: { id: '1', email: 'medic@clinixcore.test', role: FAKE_ROLE },
          accessToken: buildAccessTokenExpiringIn(expiresInSeconds),
          mustChangePassword: false,
        })
        renderHook(() => useSessionLifecycle())
        await flushMountTimeRestore()

        // When
        await act(async () => {
          await vi.advanceTimersByTimeAsync(expiresInSeconds * 1000 - PROACTIVE_REFRESH_BUFFER_MS)
        })

        // Then
        expect(useAuthStore.getState().accessToken).toBeNull()
        expect(useAuthStore.getState().user).toBeNull()
      })
    })
  })

  describe('given the shared API client reports a 403 PASSWORD_CHANGE_REQUIRED', () => {
    describe('when the error reaches the registered API error listener', () => {
      it('then the session is flagged as requiring a password change', async () => {
        // Given
        refreshSessionOnceMock.mockResolvedValue(null)
        useAuthStore.getState().setSession({
          user: { id: '1', email: 'medic@clinixcore.test', role: FAKE_ROLE },
          accessToken: buildAccessTokenExpiringIn(900),
          mustChangePassword: false,
        })
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
          new Response(JSON.stringify({ title: 'Change required.', status: 403, code: 'PASSWORD_CHANGE_REQUIRED' }), {
            status: 403,
          }),
        )
        renderHook(() => useSessionLifecycle())
        await flushMountTimeRestore()

        // When
        await act(async () => {
          await apiRequest({ method: 'GET', path: '/api/v1/patients', suppressErrorLog: true }).catch(() => undefined)
        })

        // Then
        expect(useAuthStore.getState().mustChangePassword).toBe(true)
        fetchSpy.mockRestore()
      })
    })
  })
})
