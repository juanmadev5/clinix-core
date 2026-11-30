import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE } from '../services/patientErrorCodes'
import { CreatePatientForm } from './CreatePatientForm'

const { createPatientMock, useCreatePatientMock } = vi.hoisted(() => ({
  createPatientMock: vi.fn(),
  useCreatePatientMock: vi.fn(),
}))

vi.mock('../hooks/useCreatePatient', () => ({
  useCreatePatient: useCreatePatientMock,
}))

function mockUseCreatePatient(overrides: Partial<ReturnType<typeof useCreatePatientMock>> = {}) {
  useCreatePatientMock.mockReturnValue({
    createPatient: createPatientMock,
    isCreating: false,
    createError: null,
    ...overrides,
  })
}

describe('CreatePatientForm', () => {
  beforeEach(() => {
    createPatientMock.mockReset()
    useCreatePatientMock.mockReset()
    mockUseCreatePatient()
  })

  describe('given the required fields are left empty', () => {
    describe('when the form is submitted', () => {
      it('then it shows a validation error for each required field and never calls createPatient', async () => {
        // Given
        render(<CreatePatientForm onCreated={vi.fn()} />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /registrar paciente/i }))

        // Then
        expect(await screen.findByText(/el nombre completo es obligatorio/i)).toBeInTheDocument()
        expect(screen.getByText(/el documento de identidad es obligatorio/i)).toBeInTheDocument()
        expect(screen.getByText(/la fecha de nacimiento es obligatoria/i)).toBeInTheDocument()
        expect(createPatientMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given a date of birth in the future', () => {
    describe('when the form is submitted', () => {
      it('then it shows a validation error and never calls createPatient', async () => {
        // Given
        render(<CreatePatientForm onCreated={vi.fn()} />)
        const user = userEvent.setup()
        const futureYear = new Date().getFullYear() + 1

        // When
        await user.type(screen.getByLabelText(/nombre completo/i), 'Ada Lovelace')
        await user.type(screen.getByLabelText(/documento de identidad/i), 'DNI-123')
        await user.type(screen.getByLabelText(/fecha de nacimiento/i), `${futureYear}-01-01`)
        await user.click(screen.getByRole('button', { name: /registrar paciente/i }))

        // Then
        expect(await screen.findByText(/no puede ser futura/i)).toBeInTheDocument()
        expect(createPatientMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given valid data with no phone', () => {
    describe('when the form is submitted', () => {
      it('then it calls createPatient with the mapped input and reports the registered patient', async () => {
        // Given
        const registeredPatient = {
          id: 'patient-1',
          fullName: 'Ada Lovelace',
          documentId: 'DNI-123',
          dateOfBirth: '1990-01-15',
          phone: null,
        }
        createPatientMock.mockResolvedValue(registeredPatient)
        const onCreated = vi.fn()
        render(<CreatePatientForm onCreated={onCreated} />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/nombre completo/i), 'Ada Lovelace')
        await user.type(screen.getByLabelText(/documento de identidad/i), 'DNI-123')
        await user.type(screen.getByLabelText(/fecha de nacimiento/i), '1990-01-15')
        await user.click(screen.getByRole('button', { name: /registrar paciente/i }))

        // Then
        await vi.waitFor(() => expect(createPatientMock).toHaveBeenCalled())
        expect(createPatientMock).toHaveBeenCalledWith({
          fullName: 'Ada Lovelace',
          documentId: 'DNI-123',
          dateOfBirth: '1990-01-15',
          phone: '',
        })
        await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith(registeredPatient))
      })
    })
  })

  describe('given the hook reports a PATIENT_DOCUMENT_ID_ALREADY_REGISTERED error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized already-registered message', () => {
        // Given
        mockUseCreatePatient({
          createError: { code: PATIENT_DOCUMENT_ID_ALREADY_REGISTERED_CODE, message: 'Already registered.', status: 409 },
        })

        // When
        render(<CreatePatientForm onCreated={vi.fn()} />)

        // Then
        expect(screen.getByText(/ya existe un paciente registrado con ese documento/i)).toBeInTheDocument()
      })
    })
  })
})
