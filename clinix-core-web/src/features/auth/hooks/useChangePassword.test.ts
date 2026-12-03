import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { useAuthStore } from './authStore'
import { useChangePassword } from './useChangePassword'

const { changePasswordMock, loginMock } = vi.hoisted(() => ({ changePasswordMock: vi.fn(), loginMock: vi.fn() }))

vi.mock('../services', () => ({
  authService: { changePassword: changePasswordMock, login: loginMock },
}))

const USER = { id: 'user-1', email: 'medic@clinixcore.test', role: 'Medic' as const }
const INPUT = { currentPassword: 'a.123456', newPassword: 'NewSecret123' }

describe('useChangePassword', () => {
  beforeEach(() => {
    changePasswordMock.mockReset()
    loginMock.mockReset()
    useAuthStore.getState().setSession({ user: USER, accessToken: 'old-token', mustChangePassword: true })
  })

  describe('given the server accepts the change and the re-login succeeds', () => {
    it('then it replaces the session with the renewed one, no longer flagged for a change', async () => {
      // Given
      changePasswordMock.mockResolvedValue(undefined)
      loginMock.mockResolvedValue({ user: USER, accessToken: 'renewed-token', mustChangePassword: false })
      const { result } = renderHook(() => useChangePassword())

      // When
      let didChange = false
      await act(async () => {
        didChange = await result.current.changePassword(INPUT)
      })

      // Then
      expect(didChange).toBe(true)
      expect(changePasswordMock).toHaveBeenCalledWith(INPUT, 'old-token')
      expect(loginMock).toHaveBeenCalledWith({ email: USER.email, password: INPUT.newPassword })
      expect(useAuthStore.getState().accessToken).toBe('renewed-token')
      expect(useAuthStore.getState().mustChangePassword).toBe(false)
      expect(result.current.isChanging).toBe(false)
    })
  })

  describe('given the server accepts the change but the re-login fails', () => {
    it('then it still reports success and clears the pending-change flag, keeping the current token', async () => {
      // Given
      changePasswordMock.mockResolvedValue(undefined)
      loginMock.mockRejectedValue({ code: 'RATE_LIMIT_EXCEEDED', message: 'Too many.', status: 429 })
      const { result } = renderHook(() => useChangePassword())

      // When
      let didChange = false
      await act(async () => {
        didChange = await result.current.changePassword(INPUT)
      })

      // Then
      expect(didChange).toBe(true)
      expect(useAuthStore.getState().accessToken).toBe('old-token')
      expect(useAuthStore.getState().mustChangePassword).toBe(false)
    })
  })

  describe('given the server rejects the current password', () => {
    it('then it surfaces the error, keeps the flag, and never re-logs in', async () => {
      // Given
      changePasswordMock.mockRejectedValue({ code: INVALID_CREDENTIALS_CODE, message: 'Invalid.', status: 401 })
      const { result } = renderHook(() => useChangePassword())

      // When
      let didChange = true
      await act(async () => {
        didChange = await result.current.changePassword(INPUT)
      })

      // Then
      expect(didChange).toBe(false)
      expect(result.current.changeError?.code).toBe(INVALID_CREDENTIALS_CODE)
      expect(useAuthStore.getState().mustChangePassword).toBe(true)
      expect(loginMock).not.toHaveBeenCalled()
    })
  })
})
