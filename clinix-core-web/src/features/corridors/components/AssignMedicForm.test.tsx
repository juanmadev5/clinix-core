import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CorridorEligibleMedic } from '../types/corridors.types'
import { AssignMedicForm } from './AssignMedicForm'

const { useAssignMedicMock, useCorridorDirectoryMock } = vi.hoisted(() => ({
  useAssignMedicMock: vi.fn(),
  useCorridorDirectoryMock: vi.fn(),
}))

vi.mock('../hooks/useAssignMedic', () => ({ useAssignMedic: useAssignMedicMock }))
vi.mock('../hooks/useCorridorDirectory', () => ({ useCorridorDirectory: useCorridorDirectoryMock }))

const CORRIDOR_ID = 'corridor-1'
const OTHER_CORRIDOR_ID = 'corridor-2'

const ELIGIBLE_MEDICS: CorridorEligibleMedic[] = [
  { medicId: 'medic-1', firstName: 'Grace', lastName: 'Hopper', consultingRoomNumber: 3, corridorId: null },
  { medicId: 'medic-2', firstName: 'Alan', lastName: 'Turing', consultingRoomNumber: 4, corridorId: OTHER_CORRIDOR_ID },
  { medicId: 'medic-3', firstName: 'Ada', lastName: 'Lovelace', consultingRoomNumber: 5, corridorId: CORRIDOR_ID },
]

function renderForm(onAssigned = vi.fn()) {
  render(
    <AssignMedicForm
      corridorId={CORRIDOR_ID}
      eligibleMedics={ELIGIBLE_MEDICS}
      isLoadingEligibleMedics={false}
      eligibleMedicsError={null}
      onAssigned={onAssigned}
      onCancel={vi.fn()}
    />,
  )
  return { onAssigned, user: userEvent.setup() }
}

describe('AssignMedicForm', () => {
  const assignMedic = vi.fn()

  beforeEach(() => {
    assignMedic.mockReset()
    useAssignMedicMock.mockReturnValue({ assignMedic, isAssigning: false, assignError: null })
    useCorridorDirectoryMock.mockReturnValue({
      items: [
        { id: CORRIDOR_ID, name: 'Pasillo A' },
        { id: OTHER_CORRIDOR_ID, name: 'Pasillo B' },
      ],
      isLoading: false,
      loadError: null,
      refetch: vi.fn(),
    })
  })

  describe('given eligible médicos in different situations', () => {
    it('then it says where each one works today and disables the one already here', () => {
      // When
      renderForm()

      // Then
      expect(screen.getByText(/sin pasillo asignado/i)).toBeInTheDocument()
      expect(screen.getByText(/actualmente en pasillo b/i)).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /ada lovelace/i })).toBeDisabled()
      expect(screen.getByRole('button', { name: /asignar médico/i })).toBeDisabled()
    })
  })

  describe('when a médico assigned to another corridor is picked', () => {
    it('then it warns that assigning moves them and relabels the action', async () => {
      // Given
      const { user } = renderForm()

      // When
      await user.click(screen.getByRole('radio', { name: /alan turing/i }))

      // Then
      expect(screen.getByRole('alert')).toHaveTextContent(/alan turing atiende actualmente en pasillo b/i)
      expect(screen.getByRole('button', { name: /mover médico a este pasillo/i })).toBeEnabled()
    })
  })

  describe('when an unassigned médico is picked and submitted', () => {
    it('then it assigns that médico and reports the assignment', async () => {
      // Given
      const assignment = { id: 'assignment-1', corridorId: CORRIDOR_ID, medicId: 'medic-1' }
      assignMedic.mockResolvedValue(assignment)
      const { user, onAssigned } = renderForm()

      // When
      await user.click(screen.getByRole('radio', { name: /grace hopper/i }))
      await user.click(screen.getByRole('button', { name: /asignar médico/i }))

      // Then
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(assignMedic).toHaveBeenCalledWith('medic-1')
      expect(onAssigned).toHaveBeenCalledWith(assignment)
    })
  })

  describe('when searching', () => {
    it('then it narrows the list by name or room number', async () => {
      // Given
      const { user } = renderForm()

      // When
      await user.type(screen.getByRole('searchbox', { name: /buscar médicos/i }), '4')

      // Then
      expect(screen.getAllByRole('radio')).toHaveLength(1)
      expect(screen.getByRole('radio', { name: /alan turing/i })).toBeInTheDocument()
    })
  })
})
