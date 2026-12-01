import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMedicsBySpecialty } from './useMedicsBySpecialty'

const { listMedicsBySpecialtyMock, useAuthMock } = vi.hoisted(() => ({
  listMedicsBySpecialtyMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  appointmentsService: { listMedicsBySpecialty: listMedicsBySpecialtyMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const ONE_MEDIC_PAGE = {
  items: [{ id: 'medic-1', firstName: 'Ada', lastName: 'Lovelace' }],
  page: 1,
  pageSize: 100,
  totalCount: 1,
  totalPages: 1,
}

describe('useMedicsBySpecialty', () => {
  beforeEach(() => {
    listMedicsBySpecialtyMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
    listMedicsBySpecialtyMock.mockResolvedValue(ONE_MEDIC_PAGE)
  })

  describe('given no specialty has been chosen yet', () => {
    it('then it never calls the service and exposes an empty médico list', () => {
      // When
      const { result } = renderHook(() => useMedicsBySpecialty(null))

      // Then
      expect(listMedicsBySpecialtyMock).not.toHaveBeenCalled()
      expect(result.current.medics).toEqual([])
    })
  })

  describe('given a specialty is chosen', () => {
    it('then it fetches that specialty\'s médicos', async () => {
      // When
      const { result } = renderHook(() => useMedicsBySpecialty('specialty-1'))

      // Then
      await waitFor(() => expect(result.current.medics).toEqual(ONE_MEDIC_PAGE.items))
      expect(listMedicsBySpecialtyMock).toHaveBeenCalledWith('specialty-1', 1, 100, 'fake-token')
    })
  })

  describe('given a specialty was chosen and is then cleared', () => {
    it('then it clears the previously loaded médicos', async () => {
      // Given
      const { result, rerender } = renderHook(({ specialtyId }) => useMedicsBySpecialty(specialtyId), {
        initialProps: { specialtyId: 'specialty-1' as string | null },
      })
      await waitFor(() => expect(result.current.medics).toEqual(ONE_MEDIC_PAGE.items))

      // When
      rerender({ specialtyId: null })

      // Then
      await waitFor(() => expect(result.current.medics).toEqual([]))
    })
  })
})
