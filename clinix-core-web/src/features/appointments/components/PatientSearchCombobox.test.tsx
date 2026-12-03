import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Field } from '../../../shared/ui'
import type { Patient } from '../../patients/types/patients.types'
import { PatientSearchCombobox } from './PatientSearchCombobox'

const { usePatientSearchMock } = vi.hoisted(() => ({ usePatientSearchMock: vi.fn() }))

vi.mock('../hooks/usePatientSearch', () => ({ usePatientSearch: usePatientSearchMock }))

const ADA: Patient = { id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }
const GRACE: Patient = { id: 'patient-2', fullName: 'Grace Hopper', documentId: 'DNI-456', dateOfBirth: '1980-12-09', phone: null }

function ControlledCombobox({ onChange }: { onChange: (patient: Patient | null) => void }) {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Field label="Paciente">
        <PatientSearchCombobox
          selectedPatient={selectedPatient}
          onSelectedPatientChange={(patient) => {
            setSelectedPatient(patient)
            onChange(patient)
          }}
        />
      </Field>
    </form>
  )
}

describe('PatientSearchCombobox', () => {
  beforeEach(() => {
    usePatientSearchMock.mockReset()
    usePatientSearchMock.mockReturnValue({ patients: [ADA, GRACE], isLoading: false, loadError: null })
  })

  describe('given the user types and moves through the suggestions with the arrow keys', () => {
    describe('when Enter is pressed', () => {
      it('then it picks the highlighted patient, shows it in the field and closes the list', async () => {
        // Given
        const onChange = vi.fn()
        render(<ControlledCombobox onChange={onChange} />)
        const user = userEvent.setup()
        const combobox = screen.getByRole('combobox', { name: 'Paciente' })

        // When
        await user.type(combobox, 'DNI')
        await user.keyboard('{ArrowDown}{ArrowDown}')
        expect(combobox).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: /grace hopper/i }).id)
        await user.keyboard('{Enter}')

        // Then
        expect(onChange).toHaveBeenLastCalledWith(GRACE)
        expect(combobox).toHaveValue('Grace Hopper (DNI-456)')
        expect(combobox).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByRole('option')).not.toBeInTheDocument()
      })
    })
  })

  describe('given a patient was already picked', () => {
    describe('when the user types again', () => {
      it('then the pick is cleared so the field never shows a different patient than the selected one', async () => {
        // Given
        const onChange = vi.fn()
        render(<ControlledCombobox onChange={onChange} />)
        const user = userEvent.setup()
        const combobox = screen.getByRole('combobox', { name: 'Paciente' })
        await user.click(combobox)
        await user.click(screen.getByRole('option', { name: /ada lovelace/i }))

        // When
        await user.type(combobox, 'x')

        // Then
        expect(onChange).toHaveBeenLastCalledWith(null)
      })
    })
  })

  describe('given the list is open', () => {
    describe('when Escape is pressed', () => {
      it('then it closes the list without picking anything', async () => {
        // Given
        const onChange = vi.fn()
        render(<ControlledCombobox onChange={onChange} />)
        const user = userEvent.setup()
        await user.type(screen.getByRole('combobox', { name: 'Paciente' }), 'Ada')
        expect(screen.getAllByRole('option')).toHaveLength(2)

        // When
        await user.keyboard('{Escape}')

        // Then
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ id: expect.any(String) }))
      })
    })
  })

  describe('given nothing matches the typed text', () => {
    it('then it says so instead of showing an empty list', async () => {
      // Given
      usePatientSearchMock.mockReturnValue({ patients: [], isLoading: false, loadError: null })
      render(<ControlledCombobox onChange={vi.fn()} />)
      const user = userEvent.setup()

      // When
      await user.type(screen.getByRole('combobox', { name: 'Paciente' }), 'zzz')

      // Then
      expect(screen.getByRole('status')).toHaveTextContent(/ningún paciente coincide/i)
    })
  })
})
