import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { useAuthStore } from './authStore'
import { useAuth } from './useAuth'

const { loginMock, logoutMock } = vi.hoisted(() => ({ loginMock: vi.fn(), logoutMock: vi.fn() }))

vi.mock('../services', () => ({
  authService: { login: loginMock, logout: logoutMock },
}))

describe('useAuth', () => {
  beforeEach(() => {
    loginMock.mockReset()
    logoutMock.mockReset()
    useAuthStore.getState().clearSession()
  })

  describe('given the auth service resolves with a session', () => {
    describe('when login is called', () => {
      it('then the hook reports the authenticated user and clears the loading state', async () => {
        // Given
        loginMock.mockResolvedValue({
          user: { email: 'medic@clinixcore.test', role: 'Medic' },
          accessToken: 'fake-token',
        })
        const { result } = renderHook(() => useAuth())

        // When
        let loginSucceeded = false
        await act(async () => {
          loginSucceeded = await result.current.login({
            email: 'medic@clinixcore.test',
            password: 'Medic123!',
          })
        })

        // Then
        expect(loginSucceeded).toBe(true)
        await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
        expect(result.current.user).toEqual({ email: 'medic@clinixcore.test', role: 'Medic' })
        expect(result.current.isLoggingIn).toBe(false)
        expect(result.current.loginError).toBeNull()
      })
    })
  })

  describe('given the auth service rejects with an INVALID_CREDENTIALS AppError', () => {
    describe('when login is called', () => {
      it('then the hook surfaces that AppError and stays unauthenticated', async () => {
        // Given
        loginMock.mockRejectedValue({
          code: INVALID_CREDENTIALS_CODE,
          message: 'Invalid email or password.',
          status: 401,
        })
        const { result } = renderHook(() => useAuth())

        // When
        let loginSucceeded = true
        await act(async () => {
          loginSucceeded = await result.current.login({
            email: 'medic@clinixcore.test',
            password: 'wrong-password',
          })
        })

        // Then
        expect(loginSucceeded).toBe(false)
        await waitFor(() => expect(result.current.loginError?.code).toBe(INVALID_CREDENTIALS_CODE))
        expect(result.current.isAuthenticated).toBe(false)
        expect(result.current.user).toBeNull()
      })
    })
  })

  describe('given the auth service resolves the logout call', () => {
    describe('when logout is called', () => {
      it('then it clears the session', async () => {
        // Given
        logoutMock.mockResolvedValue(undefined)
        useAuthStore.getState().setSession({
          user: { id: '1', email: 'medic@clinixcore.test', role: 'Medic' },
          accessToken: 'fake-token',
          mustChangePassword: false,
        })
        const { result } = renderHook(() => useAuth())

        // When
        await act(async () => {
          await result.current.logout()
        })

        // Then
        expect(logoutMock).toHaveBeenCalled()
        expect(result.current.isAuthenticated).toBe(false)
        expect(result.current.user).toBeNull()
      })
    })
  })

  describe('given the auth service rejects the logout call', () => {
    describe('when logout is called', () => {
      it('then it still clears the session, never trapping the user in a stale logged-in state', async () => {
        // Given
        logoutMock.mockRejectedValue(new Error('network error'))
        useAuthStore.getState().setSession({
          user: { id: '1', email: 'medic@clinixcore.test', role: 'Medic' },
          accessToken: 'fake-token',
          mustChangePassword: false,
        })
        const { result } = renderHook(() => useAuth())

        // When
        await act(async () => {
          await result.current.logout()
        })

        // Then
        expect(result.current.isAuthenticated).toBe(false)
        expect(result.current.user).toBeNull()
      })
    })
  })
})
