import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateConsultationNote } from './useCreateConsultationNote'

const { createConsultationNoteMock, useAuthMock } = vi.hoisted(() => ({
  createConsultationNoteMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { createConsultationNote: createConsultationNoteMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = 'patient-1'
const NOTE_INPUT = { content: 'Patient reports mild headache.' }

describe('useCreateConsultationNote', () => {
  beforeEach(() => {
    createConsultationNoteMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the service resolves with the created note', () => {
    it('then it returns the note, calls the service with this exact patient id, and clears the creating state', async () => {
      // Given
      const createdNote = { id: 'note-1', patientId: PATIENT_ID, appointmentId: null, authorId: 'author-1', ...NOTE_INPUT, createdAt: '2026-01-01T10:00:00Z' }
      createConsultationNoteMock.mockResolvedValue(createdNote)
      const { result } = renderHook(() => useCreateConsultationNote(PATIENT_ID))

      // When
      let returnedNote: unknown
      await act(async () => {
        returnedNote = await result.current.createNote(NOTE_INPUT)
      })

      // Then
      expect(returnedNote).toEqual(createdNote)
      expect(createConsultationNoteMock).toHaveBeenCalledWith(PATIENT_ID, NOTE_INPUT, 'fake-token')
      expect(result.current.isCreating).toBe(false)
      expect(result.current.createError).toBeNull()
    })
  })

  describe('given the service rejects with an AppError', () => {
    it('then it returns null and surfaces the AppError', async () => {
      // Given
      const appError = { code: 'PATIENT_ACCESS_DENIED', message: 'Forbidden.', status: 403 }
      createConsultationNoteMock.mockRejectedValue(appError)
      const { result } = renderHook(() => useCreateConsultationNote(PATIENT_ID))

      // When
      let returnedNote: unknown = 'not-yet-set'
      await act(async () => {
        returnedNote = await result.current.createNote(NOTE_INPUT)
      })

      // Then
      expect(returnedNote).toBeNull()
      await waitFor(() => expect(result.current.createError).toEqual(appError))
    })
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service and returns null', async () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })
      const { result } = renderHook(() => useCreateConsultationNote(PATIENT_ID))

      // When
      let returnedNote: unknown = 'not-yet-set'
      await act(async () => {
        returnedNote = await result.current.createNote(NOTE_INPUT)
      })

      // Then
      expect(returnedNote).toBeNull()
      expect(createConsultationNoteMock).not.toHaveBeenCalled()
    })
  })
})
