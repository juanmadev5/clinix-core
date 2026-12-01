import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAvailableSlots } from './useAvailableSlots'

const { listAvailableSlotsMock, useAuthMock } = vi.hoisted(() => ({
  listAvailableSlotsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { listAvailableSlots: listAvailableSlotsMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const ONE_SLOT_PAGE = { items: ['09:00:00'], page: 1, pageSize: 100, totalCount: 1, totalPages: 1 }

describe('useAvailableSlots', () => {
  beforeEach(() => {
    listAvailableSlotsMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listAvailableSlotsMock.mockResolvedValue(ONE_SLOT_PAGE)
  })

  describe.each([
    { medicId: null, specialtyId: 'specialty-1', date: '2026-03-10' },
    { medicId: 'medic-1', specialtyId: null, date: '2026-03-10' },
    { medicId: 'medic-1', specialtyId: 'specialty-1', date: null },
  ])('given one of médico/specialty/date is still missing ($medicId, $specialtyId, $date)', ({ medicId, specialtyId, date }) => {
    it('then it never calls the service and exposes an empty slot list', () => {
      // When
      const { result } = renderHook(() => useAvailableSlots(medicId, specialtyId, date))

      // Then
      expect(listAvailableSlotsMock).not.toHaveBeenCalled()
      expect(result.current.slots).toEqual([])
    })
  })

  describe('given médico, specialty, and date are all chosen', () => {
    it('then it fetches that médico\'s available slots for that specialty/date', async () => {
      // When
      const { result } = renderHook(() => useAvailableSlots('medic-1', 'specialty-1', '2026-03-10'))

      // Then
      await waitFor(() => expect(result.current.slots).toEqual(ONE_SLOT_PAGE.items))
      expect(listAvailableSlotsMock).toHaveBeenCalledWith('medic-1', 'specialty-1', '2026-03-10', 1, 100, 'fake-token')
    })
  })

  describe('given the date changes after slots were already loaded', () => {
    it('then it re-fetches for the new date', async () => {
      // Given
      const { rerender } = renderHook(({ date }) => useAvailableSlots('medic-1', 'specialty-1', date), {
        initialProps: { date: '2026-03-10' },
      })
      await waitFor(() => expect(listAvailableSlotsMock).toHaveBeenCalledTimes(1))

      // When
      rerender({ date: '2026-03-11' })

      // Then
      await waitFor(() =>
        expect(listAvailableSlotsMock).toHaveBeenLastCalledWith('medic-1', 'specialty-1', '2026-03-11', 1, 100, 'fake-token'),
      )
    })
  })
})
