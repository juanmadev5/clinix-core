import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMedicConsultingRoomNumber } from './useMedicConsultingRoomNumber'

const { getConsultingRoomNumberMock, assignConsultingRoomNumberMock } = vi.hoisted(() => ({
  getConsultingRoomNumberMock: vi.fn(),
  assignConsultingRoomNumberMock: vi.fn(),
}))

vi.mock('../services', () => ({
  medicConfigurationService: {
    getConsultingRoomNumber: getConsultingRoomNumberMock,
    assignConsultingRoomNumber: assignConsultingRoomNumberMock,
  },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

const MEDIC_ID = 'medic-1'

describe('useMedicConsultingRoomNumber', () => {
  beforeEach(() => {
    getConsultingRoomNumberMock.mockReset()
    assignConsultingRoomNumberMock.mockReset()
    getConsultingRoomNumberMock.mockResolvedValue(7)
  })

  describe('given the médico has a number assigned', () => {
    it('then it loads and exposes it', async () => {
      // When
      const { result } = renderHook(() => useMedicConsultingRoomNumber(MEDIC_ID))

      // Then
      await waitFor(() => expect(result.current.consultingRoomNumber).toBe(7))
      expect(result.current.isLoading).toBe(false)
      expect(getConsultingRoomNumberMock).toHaveBeenCalledWith(MEDIC_ID, 'fake-token')
    })
  })

  describe('given the number is cleared', () => {
    it('then it sends null and exposes the cleared value', async () => {
      // Given
      assignConsultingRoomNumberMock.mockResolvedValue(null)
      const { result } = renderHook(() => useMedicConsultingRoomNumber(MEDIC_ID))
      await waitFor(() => expect(result.current.consultingRoomNumber).toBe(7))

      // When
      let didSave = false
      await act(async () => {
        didSave = await result.current.saveConsultingRoomNumber(null)
      })

      // Then
      expect(didSave).toBe(true)
      expect(assignConsultingRoomNumberMock).toHaveBeenCalledWith(MEDIC_ID, null, 'fake-token')
      expect(result.current.consultingRoomNumber).toBeNull()
    })
  })

  describe('given the server rejects the save', () => {
    it('then it keeps the previous number and surfaces the error', async () => {
      // Given
      assignConsultingRoomNumberMock.mockRejectedValue({ code: 'MEDIC_CONFIGURATION_NOT_ALLOWED', message: 'No.', status: 403 })
      const { result } = renderHook(() => useMedicConsultingRoomNumber(MEDIC_ID))
      await waitFor(() => expect(result.current.consultingRoomNumber).toBe(7))

      // When
      let didSave = true
      await act(async () => {
        didSave = await result.current.saveConsultingRoomNumber(9)
      })

      // Then
      expect(didSave).toBe(false)
      expect(result.current.consultingRoomNumber).toBe(7)
      expect(result.current.saveError?.code).toBe('MEDIC_CONFIGURATION_NOT_ALLOWED')
    })
  })
})
