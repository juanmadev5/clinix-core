import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BookAppointmentForm } from './BookAppointmentForm'

const {
  createAppointmentMock,
  useCreateAppointmentMock,
  usePatientSearchMock,
  useSpecialtyOptionsMock,
  useMedicsBySpecialtyMock,
  useAvailableSlotsMock,
} = vi.hoisted(() => ({
  createAppointmentMock: vi.fn(),
  useCreateAppointmentMock: vi.fn(),
  usePatientSearchMock: vi.fn(),
  useSpecialtyOptionsMock: vi.fn(),
  useMedicsBySpecialtyMock: vi.fn(),
  useAvailableSlotsMock: vi.fn(),
}))

vi.mock('../hooks/useCreateAppointment', () => ({ useCreateAppointment: useCreateAppointmentMock }))
vi.mock('../hooks/usePatientSearch', () => ({ usePatientSearch: usePatientSearchMock }))
vi.mock('../hooks/useSpecialtyOptions', () => ({ useSpecialtyOptions: useSpecialtyOptionsMock }))
vi.mock('../hooks/useMedicsBySpecialty', () => ({ useMedicsBySpecialty: useMedicsBySpecialtyMock }))
vi.mock('../hooks/useAvailableSlots', () => ({ useAvailableSlots: useAvailableSlotsMock }))

const PATIENT = { id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }
const SPECIALTY = { id: 'specialty-1', name: 'Cardiología' }
const OTHER_SPECIALTY = { id: 'specialty-2', name: 'Dermatología' }
const MEDIC = { id: 'medic-1', firstName: 'Grace', lastName: 'Hopper' }
const FUTURE_DATE = `${new Date().getFullYear() + 1}-03-10`

function mockDefaultHooks() {
  useCreateAppointmentMock.mockReturnValue({ createAppointment: createAppointmentMock, isCreating: false, createError: null })
  usePatientSearchMock.mockReturnValue({ patients: [PATIENT], isLoading: false, loadError: null })
  useSpecialtyOptionsMock.mockReturnValue({ specialties: [SPECIALTY, OTHER_SPECIALTY], isLoading: false, loadError: null })
  useMedicsBySpecialtyMock.mockImplementation((specialtyId: string | null) => {
    if (specialtyId === SPECIALTY.id) {
      return { medics: [MEDIC], isLoading: false, loadError: null }
    }
    return { medics: [], isLoading: false, loadError: null }
  })
  useAvailableSlotsMock.mockImplementation((medicId: string | null, specialtyId: string | null, date: string | null) => {
    if (medicId === MEDIC.id && specialtyId === SPECIALTY.id && date === FUTURE_DATE) {
      return { slots: ['09:00:00'], isLoading: false, loadError: null }
    }
    return { slots: [], isLoading: false, loadError: null }
  })
}

describe('BookAppointmentForm', () => {
  beforeEach(() => {
    createAppointmentMock.mockReset()
    useCreateAppointmentMock.mockReset()
    usePatientSearchMock.mockReset()
    useSpecialtyOptionsMock.mockReset()
    useMedicsBySpecialtyMock.mockReset()
    useAvailableSlotsMock.mockReset()
    mockDefaultHooks()
  })

  describe('given no specialty has been chosen yet', () => {
    it('then the médico and available-time pickers are disabled', () => {
      // When
      render(<BookAppointmentForm onBooked={vi.fn()} />)

      // Then
      expect(screen.getByLabelText(/médico/i)).toBeDisabled()
      expect(screen.getByRole('group', { name: /horario disponible/i })).toBeDisabled()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })
  })

  describe('given the user picks a patient, specialty, médico, date and slot', () => {
    describe('when the form is submitted', () => {
      it('then it cascades médico/slot options and books the appointment with the mapped input', async () => {
        // Given
        const bookedAppointment = {
          id: 'appointment-1',
          patientId: PATIENT.id,
          patientFullName: PATIENT.fullName,
          medicId: MEDIC.id,
          medicFirstName: MEDIC.firstName,
          medicLastName: MEDIC.lastName,
          specialtyId: SPECIALTY.id,
          specialtyName: SPECIALTY.name,
          date: FUTURE_DATE,
          startTime: '09:00:00',
          endTime: '09:30:00',
          status: 'scheduled',
        }
        createAppointmentMock.mockResolvedValue(bookedAppointment)
        const onBooked = vi.fn()
        render(<BookAppointmentForm onBooked={onBooked} />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByRole('combobox', { name: /paciente/i }), 'Ada')
        await user.click(screen.getByRole('option', { name: /ada lovelace/i }))
        await user.selectOptions(screen.getByLabelText(/especialidad/i), SPECIALTY.id)
        expect(screen.getByLabelText(/médico/i)).toBeEnabled()
        await user.selectOptions(screen.getByLabelText(/médico/i), MEDIC.id)
        await user.type(screen.getByLabelText(/^fecha$/i), FUTURE_DATE)
        expect(screen.getByRole('group', { name: /horario disponible/i })).toBeEnabled()
        await user.click(screen.getByRole('radio', { name: '09:00' }))
        await user.click(screen.getByRole('button', { name: /agendar turno/i }))

        // Then
        await vi.waitFor(() => expect(createAppointmentMock).toHaveBeenCalled())
        expect(createAppointmentMock).toHaveBeenCalledWith({
          patientId: PATIENT.id,
          specialtyId: SPECIALTY.id,
          medicId: MEDIC.id,
          date: FUTURE_DATE,
          startTime: '09:00:00',
        })
        await vi.waitFor(() => expect(onBooked).toHaveBeenCalledWith(bookedAppointment))
      })
    })
  })

  describe('given choosing a different specialty after a médico was already selected', () => {
    it('then it resets the médico back to unselected', async () => {
      // Given
      render(<BookAppointmentForm onBooked={vi.fn()} />)
      const user = userEvent.setup()
      await user.selectOptions(screen.getByLabelText(/especialidad/i), SPECIALTY.id)
      await user.selectOptions(screen.getByLabelText(/médico/i), MEDIC.id)
      expect(screen.getByLabelText(/médico/i)).toHaveValue(MEDIC.id)

      // When
      await user.selectOptions(screen.getByLabelText(/especialidad/i), OTHER_SPECIALTY.id)

      // Then
      expect(screen.getByLabelText(/médico/i)).toHaveValue('')
    })
  })

  describe('given the hook reports an APPOINTMENT_SLOT_UNAVAILABLE error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized slot-unavailable message', () => {
        // Given
        useCreateAppointmentMock.mockReturnValue({
          createAppointment: createAppointmentMock,
          isCreating: false,
          createError: { code: 'APPOINTMENT_SLOT_UNAVAILABLE', message: 'Slot no longer available.', status: 409 },
        })

        // When
        render(<BookAppointmentForm onBooked={vi.fn()} />)

        // Then
        expect(screen.getByText(/ya fue reservado por otra persona/i)).toBeInTheDocument()
      })
    })
  })
})
