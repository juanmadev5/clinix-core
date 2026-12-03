import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppointmentList } from './useAppointmentList'

const { listAppointmentsMock, useAuthMock } = vi.hoisted(() => ({
  listAppointmentsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { listAppointments: listAppointmentsMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }

const ONE_APPOINTMENT_PAGE = {
  items: [
    {
      id: 'appointment-1',
      patientId: 'patient-1',
      patientFullName: 'Ada Lovelace',
      medicId: 'medic-1',
      medicFirstName: 'Grace',
      medicLastName: 'Hopper',
      specialtyId: 'specialty-1',
      specialtyName: 'Cardiología',
      date: '2026-03-10',
      startTime: '09:00:00',
      endTime: '09:30:00',
      status: 'scheduled',
    },
  ],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  totalPages: 1,
}

describe('useAppointmentList', () => {
  beforeEach(() => {
    listAppointmentsMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listAppointmentsMock.mockResolvedValue(EMPTY_PAGE)
  })

  describe('given there is no access token (not actually reachable behind ProtectedRoute)', () => {
    it('then it never calls the service', () => {
      // Given
      useAuthMock.mockReturnValue({ accessToken: null })

      // When
      renderHook(() => useAppointmentList({}))

      // Then
      expect(listAppointmentsMock).not.toHaveBeenCalled()
    })
  })

  describe('given the service resolves with a page of appointments', () => {
    it('then it exposes the items and pagination metadata, and clears the loading state', async () => {
      // Given
      listAppointmentsMock.mockResolvedValue(ONE_APPOINTMENT_PAGE)

      // When
      const { result } = renderHook(() => useAppointmentList({}))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.appointments).toEqual(ONE_APPOINTMENT_PAGE.items)
      expect(result.current.totalPages).toBe(1)
      expect(listAppointmentsMock).toHaveBeenCalledWith({}, 1, 20, 'fake-token')
    })
  })

  describe('given the service rejects', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      listAppointmentsMock.mockRejectedValue({ code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 })

      // When
      const { result } = renderHook(() => useAppointmentList({}))

      // Then
      await waitFor(() => expect(result.current.listError?.code).toBe('UNKNOWN_ERROR'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given a médico filter is provided', () => {
    it('then it forwards the filter fields to the service', async () => {
      // Given
      const filter = { medicId: 'medic-1', status: 'scheduled' as const, from: '2026-03-01', to: '2026-03-31' }

      // When
      renderHook(() => useAppointmentList(filter))

      // Then
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenCalledWith(filter, 1, 20, 'fake-token'))
    })
  })

  describe('given the page is changed', () => {
    it('then it refetches with the new page', async () => {
      // Given
      const { result } = renderHook(() => useAppointmentList({}))
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.setPage(2)
      })

      // Then
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenLastCalledWith({}, 2, 20, 'fake-token'))
    })
  })

  describe('given refetch is called', () => {
    it('then it re-runs the current query', async () => {
      // Given
      const { result } = renderHook(() => useAppointmentList({}))
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenCalledTimes(1))

      // When
      act(() => {
        result.current.refetch()
      })

      // Then
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenCalledTimes(2))
    })
  })

  describe('given a later page was chosen and then a filter changes', () => {
    it('then it queries the new filter from the first page', async () => {
      // Given
      const { result, rerender } = renderHook(({ filter }) => useAppointmentList(filter), {
        initialProps: { filter: {} as { status?: 'cancelled' } },
      })
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenCalledTimes(1))
      act(() => {
        result.current.setPage(3)
      })
      await waitFor(() => expect(listAppointmentsMock).toHaveBeenLastCalledWith({}, 3, 20, 'fake-token'))

      // When
      rerender({ filter: { status: 'cancelled' } })

      // Then
      await waitFor(() =>
        expect(listAppointmentsMock).toHaveBeenLastCalledWith({ status: 'cancelled' }, 1, 20, 'fake-token'),
      )
      expect(result.current.page).toBe(1)
    })
  })
})
