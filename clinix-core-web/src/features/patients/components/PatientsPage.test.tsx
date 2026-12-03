import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PatientsPage } from './PatientsPage'

const { usePatientListMock, setSearchTextMock } = vi.hoisted(() => ({
  usePatientListMock: vi.fn(),
  setSearchTextMock: vi.fn(),
}))

vi.mock('../hooks/usePatientList', () => ({ usePatientList: usePatientListMock }))

function mockPatientList(overrides: Partial<ReturnType<typeof usePatientListMock>> = {}) {
  usePatientListMock.mockReturnValue({
    patients: [{ id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }],
    page: 1,
    totalPages: 1,
    totalCount: 1,
    isLoading: false,
    listError: null,
    searchText: '',
    appliedSearch: '',
    setSearchText: setSearchTextMock,
    setPage: vi.fn(),
    refetch: vi.fn(),
    ...overrides,
  })
}

describe('PatientsPage', () => {
  beforeEach(() => {
    usePatientListMock.mockReset()
    setSearchTextMock.mockReset()
    mockPatientList()
  })

  describe('given the signed-in user reaches the screen (reception, medic, or special)', () => {
    it('then it shows both the new-patient action and the patient list', () => {
      // When
      render(<PatientsPage />)

      // Then
      expect(screen.getByRole('button', { name: /nuevo paciente/i })).toBeInTheDocument()
      expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
      expect(screen.getByText('DNI-123')).toBeInTheDocument()
    })

    describe('when the new-patient action is clicked', () => {
      it('then it opens the registration form in a dialog', async () => {
        // Given
        render(<PatientsPage />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /nuevo paciente/i }))

        // Then
        const dialog = screen.getByRole('dialog')
        expect(within(dialog).getByRole('button', { name: /registrar paciente/i })).toBeInTheDocument()
      })
    })
  })

  describe('given the list request fails', () => {
    it('then it shows a generic list error instead of the table', () => {
      // Given
      mockPatientList({ listError: { code: 'UNKNOWN_ERROR', message: 'Boom.', status: 500 } })

      // When
      render(<PatientsPage />)

      // Then
      expect(screen.getByText(/no se pudieron cargar los pacientes/i)).toBeInTheDocument()
      expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
    })
  })

  describe('given the user types in the search box', () => {
    it('then each keystroke updates the hook search text', async () => {
      // Given
      render(<PatientsPage />)
      const user = userEvent.setup()

      // When
      await user.type(screen.getByRole('searchbox', { name: /buscar pacientes/i }), 'A')

      // Then
      expect(setSearchTextMock).toHaveBeenCalledWith('A')
    })
  })

  describe('given a search that matches no patient', () => {
    it('then it says nothing matched that search instead of "no patients yet"', () => {
      // Given
      mockPatientList({ patients: [], searchText: 'zzz', appliedSearch: 'zzz' })

      // When
      render(<PatientsPage />)

      // Then
      expect(screen.getByText(/ningún paciente coincide con "zzz"/i)).toBeInTheDocument()
      expect(screen.queryByText(/todavía no se registraron pacientes/i)).not.toBeInTheDocument()
    })
  })
})
