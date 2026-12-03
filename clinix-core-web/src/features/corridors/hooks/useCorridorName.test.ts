import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCorridorName } from './useCorridorName'

const { listCorridorsMock, useAuthMock } = vi.hoisted(() => ({
  listCorridorsMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({ corridorsService: { listCorridors: listCorridorsMock } }))
vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const CORRIDOR_ID = '11111111-1111-1111-1111-111111111111'

function signInAs(role: string) {
  useAuthMock.mockReturnValue({ user: { id: 'user-1', email: 'user@clinixcore.test', role }, accessToken: 'fake-token' })
}

describe('useCorridorName', () => {
  beforeEach(() => {
    listCorridorsMock.mockReset()
    listCorridorsMock.mockResolvedValue({
      items: [{ id: CORRIDOR_ID, name: 'Pasillo A' }],
      page: 1,
      pageSize: 100,
      totalCount: 1,
      totalPages: 1,
    })
  })

  describe('given the corridor arrived in router state', () => {
    it('then it uses that name without listing corridors', () => {
      // Given
      signInAs('Display')

      // When
      const { result } = renderHook(() => useCorridorName(CORRIDOR_ID, { id: CORRIDOR_ID, name: 'Pasillo B' }))

      // Then
      expect(result.current.corridorName).toBe('Pasillo B')
      expect(listCorridorsMock).not.toHaveBeenCalled()
    })
  })

  describe('given no router state and a display session', () => {
    it('then it resolves the name from the corridor directory', async () => {
      // Given
      signInAs('Display')

      // When
      const { result } = renderHook(() => useCorridorName(CORRIDOR_ID, undefined))

      // Then
      await waitFor(() => expect(result.current.corridorName).toBe('Pasillo A'))
    })
  })

  describe('given no router state and a role that may not list corridors', () => {
    it('then it never calls the display-only endpoint and resolves nothing', () => {
      // Given
      signInAs('Medic')

      // When
      const { result } = renderHook(() => useCorridorName(CORRIDOR_ID, undefined))

      // Then
      expect(result.current.corridorName).toBeNull()
      expect(listCorridorsMock).not.toHaveBeenCalled()
    })
  })
})
