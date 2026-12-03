import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePatientRecordMutation } from './usePatientRecordMutation'

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

interface FakeInput {
  content: string
}

interface FakeRecord {
  id: string
  content: string
}

const INPUT: FakeInput = { content: 'Patient reports mild headache.' }
const CREATED_RECORD: FakeRecord = { id: 'record-1', content: INPUT.content }

describe('usePatientRecordMutation', () => {
  const request = vi.fn<(input: FakeInput, accessToken: string) => Promise<FakeRecord>>()

  beforeEach(() => {
    request.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the request resolves', () => {
    it('then it returns the created record, passes the input and token through, and clears the in-flight state', async () => {
      // Given
      request.mockResolvedValue(CREATED_RECORD)
      const { result } = renderHook(() => usePatientRecordMutation(request))

      // When
      let returnedRecord: unknown
      await act(async () => {
        returnedRecord = await result.current.mutate(INPUT)
      })

      // Then
      expect(returnedRecord).toEqual(CREATED_RECORD)
      expect(request).toHaveBeenCalledWith(INPUT, 'fake-token')
      expect(result.current.isMutating).toBe(false)
      expect(result.current.mutationError).toBeNull()
    })
  })

  describe('given the request is still in flight', () => {
    it('then it reports isMutating until the request settles', async () => {
      // Given
      let resolveRequest: (record: FakeRecord) => void = () => {}
      request.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve
          }),
      )
      const { result } = renderHook(() => usePatientRecordMutation(request))

      // When
      let pendingMutation: Promise<FakeRecord | null> = Promise.resolve(null)
      act(() => {
        pendingMutation = result.current.mutate(INPUT)
      })

      // Then
      await waitFor(() => expect(result.current.isMutating).toBe(true))
      await act(async () => {
        resolveRequest(CREATED_RECORD)
        await pendingMutation
      })
      expect(result.current.isMutating).toBe(false)
    })
  })

  describe('given the request rejects', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'PATIENT_ACCESS_DENIED', message: 'Forbidden.', status: 403 }
      request.mockRejectedValue(appError)
      const { result } = renderHook(() => usePatientRecordMutation(request))

      // When
      let returnedRecord: unknown = 'not-yet-set'
      await act(async () => {
        returnedRecord = await result.current.mutate(INPUT)
      })

      // Then
      expect(returnedRecord).toBeNull()
      expect(result.current.mutationError).toEqual(appError)
      expect(result.current.isMutating).toBe(false)
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the request and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => usePatientRecordMutation(request))

      // When
      let returnedRecord: unknown = 'not-yet-set'
      await act(async () => {
        returnedRecord = await result.current.mutate(INPUT)
      })

      // Then
      expect(returnedRecord).toBeNull()
      expect(request).not.toHaveBeenCalled()
    })
  })
})
