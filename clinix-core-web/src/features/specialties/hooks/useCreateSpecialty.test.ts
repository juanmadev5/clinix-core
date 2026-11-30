import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateSpecialty } from './useCreateSpecialty'

const { createSpecialtyMock, useAuthMock } = vi.hoisted(() => ({
  createSpecialtyMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  specialtiesService: { createSpecialty: createSpecialtyMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

describe('useCreateSpecialty', () => {
  beforeEach(() => {
    createSpecialtyMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the created specialty', () => {
    it('then it returns the specialty and clears the creating state', async () => {
      // Given
      const createdSpecialty = { id: 'specialty-1', name: 'Cardiología' }
      createSpecialtyMock.mockResolvedValue(createdSpecialty)
      const { result } = renderHook(() => useCreateSpecialty())

      // When
      let returnedSpecialty: unknown
      await act(async () => {
        returnedSpecialty = await result.current.createSpecialty({ name: 'Cardiología' })
      })

      // Then
      expect(returnedSpecialty).toEqual(createdSpecialty)
      expect(result.current.isCreating).toBe(false)
      expect(result.current.createError).toBeNull()
    })
  })

  describe('given the service rejects with an AppError', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'SPECIALTY_NAME_ALREADY_REGISTERED', message: 'Already registered.', status: 409 }
      createSpecialtyMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useCreateSpecialty())

      // When
      let returnedSpecialty: unknown = 'not-yet-set'
      await act(async () => {
        returnedSpecialty = await result.current.createSpecialty({ name: 'Cardiología' })
      })

      // Then
      expect(returnedSpecialty).toBeNull()
      await waitFor(() => expect(result.current.createError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useCreateSpecialty())

      // When
      let returnedSpecialty: unknown = 'not-yet-set'
      await act(async () => {
        returnedSpecialty = await result.current.createSpecialty({ name: 'Cardiología' })
      })

      // Then
      expect(returnedSpecialty).toBeNull()
      expect(createSpecialtyMock).not.toHaveBeenCalled()
    })
  })
})
