import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SpecialtiesPage } from './SpecialtiesPage'

const { useAuthMock, useSpecialtyListMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useSpecialtyListMock: vi.fn(),
}))

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../hooks/useSpecialtyList', () => ({ useSpecialtyList: useSpecialtyListMock }))

function mockSpecialtyList() {
  useSpecialtyListMock.mockReturnValue({
    specialties: [{ id: 'specialty-1', name: 'Cardiología' }],
    page: 1,
    totalPages: 1,
    totalCount: 1,
    isLoading: false,
    listError: null,
    setPage: vi.fn(),
    refetch: vi.fn(),
  })
}

describe('SpecialtiesPage', () => {
  beforeEach(() => {
    useAuthMock.mockReset()
    useSpecialtyListMock.mockReset()
    mockSpecialtyList()
  })

  describe('given the signed-in user is an admin', () => {
    it('then it offers the new-specialty action', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'admin-1', email: 'admin1@clinixcore.test', role: 'Admin' } })

      // When
      render(<SpecialtiesPage />)

      // Then
      expect(screen.getByRole('button', { name: /nueva especialidad/i })).toBeInTheDocument()
    })

    describe('when the new-specialty action is clicked', () => {
      it('then it opens the create-specialty form in a dialog', async () => {
        // Given
        useAuthMock.mockReturnValue({ user: { id: 'admin-1', email: 'admin1@clinixcore.test', role: 'Admin' } })
        render(<SpecialtiesPage />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /nueva especialidad/i }))

        // Then
        const dialog = screen.getByRole('dialog')
        expect(within(dialog).getByRole('button', { name: /crear especialidad/i })).toBeInTheDocument()
      })
    })
  })

  describe('given the signed-in user is a medic', () => {
    it('then it still offers the new-specialty action, since the real mode-derived rule is enforced server-side', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'medic-1', email: 'medic1@clinixcore.test', role: 'Medic' } })

      // When
      render(<SpecialtiesPage />)

      // Then
      expect(screen.getByRole('button', { name: /nueva especialidad/i })).toBeInTheDocument()
    })
  })

  describe('given the signed-in user is reception', () => {
    it('then it hides the new-specialty action, since reception can never create one', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'reception-1', email: 'reception1@clinixcore.test', role: 'Reception' } })

      // When
      render(<SpecialtiesPage />)

      // Then
      expect(screen.queryByRole('button', { name: /nueva especialidad/i })).not.toBeInTheDocument()
      expect(screen.getByText('Cardiología')).toBeInTheDocument()
    })
  })
})
