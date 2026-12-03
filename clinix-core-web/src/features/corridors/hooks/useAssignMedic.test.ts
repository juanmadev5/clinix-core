import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE } from '../services/corridorErrorCodes'
import { useAssignMedic } from './useAssignMedic'

const { assignMedicMock, useAuthMock } = vi.hoisted(() => ({
  assignMedicMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({ corridorsService: { assignMedic: assignMedicMock } }))
vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const CORRIDOR_ID = 'corridor-1'

describe('useAssignMedic', () => {
  beforeEach(() => {
    assignMedicMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the backend accepts the assignment', () => {
    it('then it assigns to this corridor and returns the assignment', async () => {
      // Given
      const assignment = { id: 'assignment-1', corridorId: CORRIDOR_ID, medicId: 'medic-1' }
      assignMedicMock.mockResolvedValue(assignment)
      const { result } = renderHook(() => useAssignMedic(CORRIDOR_ID))

      // When
      let returned: unknown
      await act(async () => {
        returned = await result.current.assignMedic('medic-1')
      })

      // Then
      expect(assignMedicMock).toHaveBeenCalledWith(CORRIDOR_ID, 'medic-1', 'fake-token')
      expect(returned).toEqual(assignment)
      expect(result.current.assignError).toBeNull()
    })
  })

  describe('given the médico is no longer eligible', () => {
    it('then it returns null and exposes the error code', async () => {
      // Given
      assignMedicMock.mockRejectedValue({ code: MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE, message: 'x', status: 400 })
      const { result } = renderHook(() => useAssignMedic(CORRIDOR_ID))

      // When
      let returned: unknown
      await act(async () => {
        returned = await result.current.assignMedic('medic-1')
      })

      // Then
      expect(returned).toBeNull()
      expect(result.current.assignError?.code).toBe(MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE)
      expect(result.current.isAssigning).toBe(false)
    })
  })
})
