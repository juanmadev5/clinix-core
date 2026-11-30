import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PatientsPage } from './PatientsPage'

const { usePatientListMock } = vi.hoisted(() => ({
  usePatientListMock: vi.fn(),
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
    setPage: vi.fn(),
    refetch: vi.fn(),
    ...overrides,
  })
}

describe('PatientsPage', () => {
  beforeEach(() => {
    usePatientListMock.mockReset()
    mockPatientList()
  })

  describe('given the signed-in user reaches the screen (reception, medic, or special)', () => {
    it('then it shows both the registration form and the patient list', () => {
      // When
      render(<PatientsPage />)

      // Then
      expect(screen.getByRole('button', { name: /registrar paciente/i })).toBeInTheDocument()
      expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
      expect(screen.getByText('DNI-123')).toBeInTheDocument()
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
})
