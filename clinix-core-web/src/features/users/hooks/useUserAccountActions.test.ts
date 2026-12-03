import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { INVALID_CREDENTIALS_CODE } from '../../auth/services/authErrorCodes'
import { useUserAccountActions } from './useUserAccountActions'

const { deactivateUserMock, reactivateUserMock, resetPasswordMock, useAuthMock } = vi.hoisted(() => ({
  deactivateUserMock: vi.fn(),
  reactivateUserMock: vi.fn(),
  resetPasswordMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  usersService: {
    deactivateUser: deactivateUserMock,
    reactivateUser: reactivateUserMock,
    resetPassword: resetPasswordMock,
  },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const ADMIN_TARGET = {
  id: 'target-admin',
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@clinixcore.test',
  role: 'Admin' as const,
  isActive: true,
}

const MEDIC_TARGET = {
  id: 'target-medic',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@clinixcore.test',
  role: 'Medic' as const,
  isActive: true,
}

function mockActingUser(email: string, role: string) {
  useAuthMock.mockReturnValue({ user: { email, role }, accessToken: 'fake-token' })
}

describe('useUserAccountActions', () => {
  beforeEach(() => {
    deactivateUserMock.mockReset()
    reactivateUserMock.mockReset()
    resetPasswordMock.mockReset()
    useAuthMock.mockReset()
  })

  describe('canManage', () => {
    describe('given the acting admin targets another admin', () => {
      it('then it allows management', () => {
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const { result } = renderHook(() => useUserAccountActions())

        expect(result.current.canManage(ADMIN_TARGET)).toBe(true)
      })
    })

    describe('given the acting admin targets their own account', () => {
      it('then it never allows self-action', () => {
        mockActingUser(ADMIN_TARGET.email, 'Admin')
        const { result } = renderHook(() => useUserAccountActions())

        expect(result.current.canManage(ADMIN_TARGET)).toBe(false)
      })
    })

    describe('given the acting role does not outrank the target role', () => {
      it('then it disallows management', () => {
        mockActingUser('reception1@clinixcore.test', 'Reception')
        const { result } = renderHook(() => useUserAccountActions())

        expect(result.current.canManage(MEDIC_TARGET)).toBe(false)
      })
    })
  })

  describe('needsStepUpReauthentication', () => {
    describe('given an admin acting on another admin', () => {
      it('then it requires step-up re-authentication', () => {
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const { result } = renderHook(() => useUserAccountActions())

        expect(result.current.needsStepUpReauthentication(ADMIN_TARGET)).toBe(true)
      })
    })

    describe('given an admin acting on a medic', () => {
      it('then it never requires step-up re-authentication', () => {
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const { result } = renderHook(() => useUserAccountActions())

        expect(result.current.needsStepUpReauthentication(MEDIC_TARGET)).toBe(false)
      })
    })
  })

  describe('deactivate', () => {
    describe('given the service resolves with the deactivated status', () => {
      it('then it returns the updated status and forwards the step-up password', async () => {
        // Given
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const deactivatedStatus = { ...ADMIN_TARGET, isActive: false }
        deactivateUserMock.mockResolvedValue(deactivatedStatus)
        const { result } = renderHook(() => useUserAccountActions())

        // When
        let returnedStatus
        await act(async () => {
          returnedStatus = await result.current.deactivate(ADMIN_TARGET, 'my-own-password')
        })

        // Then
        expect(deactivateUserMock).toHaveBeenCalledWith(ADMIN_TARGET.id, 'fake-token', 'my-own-password')
        expect(returnedStatus).toEqual(deactivatedStatus)
      })
    })

    describe('given the service rejects with an INVALID_CREDENTIALS AppError (wrong step-up password)', () => {
      it('then it returns null and surfaces that AppError', async () => {
        // Given
        mockActingUser('admin1@clinixcore.test', 'Admin')
        deactivateUserMock.mockRejectedValue({
          code: INVALID_CREDENTIALS_CODE,
          message: 'Invalid credentials.',
          status: 401,
        })
        const { result } = renderHook(() => useUserAccountActions())

        // When
        let returnedStatus
        await act(async () => {
          returnedStatus = await result.current.deactivate(ADMIN_TARGET, 'wrong-password')
        })

        // Then
        expect(returnedStatus).toBeNull()
        await waitFor(() => expect(result.current.actionError?.code).toBe(INVALID_CREDENTIALS_CODE))
      })
    })
  })

  describe('reactivate', () => {
    describe('given the service resolves with the reactivated status', () => {
      it('then it returns the updated status', async () => {
        // Given
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const reactivatedStatus = { ...MEDIC_TARGET, isActive: true }
        reactivateUserMock.mockResolvedValue(reactivatedStatus)
        const { result } = renderHook(() => useUserAccountActions())

        // When
        let returnedStatus
        await act(async () => {
          returnedStatus = await result.current.reactivate(MEDIC_TARGET)
        })

        // Then
        expect(reactivateUserMock).toHaveBeenCalledWith(MEDIC_TARGET.id, 'fake-token', undefined)
        expect(returnedStatus).toEqual(reactivatedStatus)
      })
    })
  })

  describe('resetPassword', () => {
    describe('given the service resolves with the reset confirmation', () => {
      it('then it returns the reset result', async () => {
        // Given
        mockActingUser('admin1@clinixcore.test', 'Admin')
        const resetResult = { ...MEDIC_TARGET, passwordResetAt: '2026-11-30T12:00:00Z' }
        resetPasswordMock.mockResolvedValue(resetResult)
        const { result } = renderHook(() => useUserAccountActions())

        // When
        let returnedResult
        await act(async () => {
          returnedResult = await result.current.resetPassword(MEDIC_TARGET)
        })

        // Then
        expect(returnedResult).toEqual(resetResult)
      })
    })
  })
})
