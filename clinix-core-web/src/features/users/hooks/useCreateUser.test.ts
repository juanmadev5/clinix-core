import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { USER_CREATION_NOT_ALLOWED_CODE } from '../services/userErrorCodes'
import { useCreateUser } from './useCreateUser'

const { createUserMock, useAuthMock } = vi.hoisted(() => ({
  createUserMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  usersService: { createUser: createUserMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const CREATE_USER_INPUT = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@clinixcore.test',
  password: 'Sup3rSecret!',
  role: 'Admin' as const,
}

describe('useCreateUser', () => {
  beforeEach(() => {
    createUserMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    describe('when createUser is called', () => {
      it('then it resolves with null and never calls the service', async () => {
        // Given
        useAuthMock.mockReturnValue({ accessToken: null })
        const { result } = renderHook(() => useCreateUser())

        // When
        let createdAccount
        await act(async () => {
          createdAccount = await result.current.createUser(CREATE_USER_INPUT)
        })

        // Then
        expect(createdAccount).toBeNull()
        expect(createUserMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given the service resolves with the created account', () => {
    describe('when createUser is called', () => {
      it('then it returns the account and clears the loading state', async () => {
        // Given
        const createdAccount = {
          id: 'user-1',
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.test',
          role: 'Admin',
        }
        createUserMock.mockResolvedValue(createdAccount)
        const { result } = renderHook(() => useCreateUser())

        // When
        let returnedAccount
        await act(async () => {
          returnedAccount = await result.current.createUser(CREATE_USER_INPUT)
        })

        // Then
        expect(createUserMock).toHaveBeenCalledWith(CREATE_USER_INPUT, 'fake-token')
        expect(returnedAccount).toEqual(createdAccount)
        await waitFor(() => expect(result.current.isCreating).toBe(false))
        expect(result.current.createError).toBeNull()
      })
    })
  })

  describe('given the service rejects with a USER_CREATION_NOT_ALLOWED AppError', () => {
    describe('when createUser is called', () => {
      it('then it returns null and surfaces that AppError', async () => {
        // Given
        createUserMock.mockRejectedValue({
          code: USER_CREATION_NOT_ALLOWED_CODE,
          message: 'Not allowed.',
          status: 403,
        })
        const { result } = renderHook(() => useCreateUser())

        // When
        let returnedAccount
        await act(async () => {
          returnedAccount = await result.current.createUser(CREATE_USER_INPUT)
        })

        // Then
        expect(returnedAccount).toBeNull()
        await waitFor(() => expect(result.current.createError?.code).toBe(USER_CREATION_NOT_ALLOWED_CODE))
      })
    })
  })
})
