import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePatientSearch } from './usePatientSearch'

const { listPatientsMock } = vi.hoisted(() => ({ listPatientsMock: vi.fn() }))

vi.mock('../../patients/services', () => ({
  patientsService: { listPatients: listPatientsMock },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

const ADA = { id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }

function pageOf(items: unknown[]) {
  return { items, page: 1, pageSize: 8, totalCount: items.length, totalPages: 1 }
}

describe('usePatientSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    listPatientsMock.mockReset()
    listPatientsMock.mockResolvedValue(pageOf([ADA]))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given the picker is closed', () => {
    it('then it never queries', async () => {
      // When
      renderHook(() => usePatientSearch('Ada', false))
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })

      // Then
      expect(listPatientsMock).not.toHaveBeenCalled()
    })
  })

  describe('given the user keeps typing while the picker is open', () => {
    it('then it reports loading until the final text is answered, querying with the trimmed text', async () => {
      // Given
      const { result, rerender } = renderHook(({ text }) => usePatientSearch(text, true), {
        initialProps: { text: '' },
      })
      await waitFor(() => expect(listPatientsMock).toHaveBeenCalledWith({ search: '' }, 1, 8, 'fake-token'))

      // When
      rerender({ text: 'Ad' })
      rerender({ text: 'Ada ' })

      // Then
      expect(result.current.isLoading).toBe(true)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })
      await waitFor(() => expect(result.current.patients).toEqual([ADA]))
      expect(result.current.isLoading).toBe(false)
      expect(listPatientsMock).toHaveBeenLastCalledWith({ search: 'Ada' }, 1, 8, 'fake-token')
      expect(listPatientsMock).not.toHaveBeenCalledWith({ search: 'Ad' }, 1, 8, 'fake-token')
    })
  })
})
