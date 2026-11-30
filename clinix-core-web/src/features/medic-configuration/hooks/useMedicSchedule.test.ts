import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMedicSchedule } from './useMedicSchedule'

const { getScheduleMock, replaceScheduleMock, useAuthMock } = vi.hoisted(() => ({
  getScheduleMock: vi.fn(),
  replaceScheduleMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  medicConfigurationService: { getSchedule: getScheduleMock, replaceSchedule: replaceScheduleMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const MEDIC_ID = 'medic-1'
const STORED_BLOCKS = [{ id: 'block-1', dayOfWeek: 'monday' as const, startTime: '09:00:00', endTime: '13:00:00' }]

describe('useMedicSchedule', () => {
  beforeEach(() => {
    getScheduleMock.mockReset()
    replaceScheduleMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    getScheduleMock.mockResolvedValue(STORED_BLOCKS)
  })

  describe('given no médico has been selected yet (medicId is null)', () => {
    it('then it never calls the service', () => {
      // Given / When
      renderHook(() => useMedicSchedule(null))

      // Then
      expect(getScheduleMock).not.toHaveBeenCalled()
    })
  })

  describe('given a médico id', () => {
    it('then it loads that médico\'s current schedule', async () => {
      // Given / When
      const { result } = renderHook(() => useMedicSchedule(MEDIC_ID))

      // Then
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.blocks).toEqual(STORED_BLOCKS)
      expect(getScheduleMock).toHaveBeenCalledWith(MEDIC_ID, 'fake-token')
    })
  })

  describe('given the load fails', () => {
    it('then it surfaces the AppError and clears the loading state', async () => {
      // Given
      getScheduleMock.mockRejectedValue({ code: 'MEDIC_NOT_FOUND', message: 'Not found.', status: 404 })

      // When
      const { result } = renderHook(() => useMedicSchedule(MEDIC_ID))

      // Then
      await waitFor(() => expect(result.current.loadError?.code).toBe('MEDIC_NOT_FOUND'))
      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('given saveSchedule is called with a new set of blocks', () => {
    it('then it replaces the schedule and updates the exposed blocks', async () => {
      // Given
      const newBlocks = [{ id: 'block-2', dayOfWeek: 'tuesday' as const, startTime: '10:00:00', endTime: '14:00:00' }]
      replaceScheduleMock.mockResolvedValue(newBlocks)
      const { result } = renderHook(() => useMedicSchedule(MEDIC_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      let savedBlocks: unknown
      await act(async () => {
        savedBlocks = await result.current.saveSchedule([{ dayOfWeek: 'tuesday', startTime: '10:00:00', endTime: '14:00:00' }])
      })

      // Then
      expect(replaceScheduleMock).toHaveBeenCalledWith(
        MEDIC_ID,
        [{ dayOfWeek: 'tuesday', startTime: '10:00:00', endTime: '14:00:00' }],
        'fake-token',
      )
      expect(savedBlocks).toEqual(newBlocks)
      expect(result.current.blocks).toEqual(newBlocks)
      expect(result.current.isSaving).toBe(false)
    })
  })

  describe('given saveSchedule fails with SCHEDULE_BLOCK_OVERLAP', () => {
    it('then it surfaces the AppError without changing the previously loaded blocks', async () => {
      // Given
      replaceScheduleMock.mockRejectedValue({ code: 'SCHEDULE_BLOCK_OVERLAP', message: 'Overlap.', status: 400 })
      const { result } = renderHook(() => useMedicSchedule(MEDIC_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      // When
      let savedBlocks: unknown = 'not-yet-set'
      await act(async () => {
        savedBlocks = await result.current.saveSchedule([])
      })

      // Then
      expect(savedBlocks).toBeNull()
      expect(result.current.saveError?.code).toBe('SCHEDULE_BLOCK_OVERLAP')
      expect(result.current.blocks).toEqual(STORED_BLOCKS)
    })
  })
})
