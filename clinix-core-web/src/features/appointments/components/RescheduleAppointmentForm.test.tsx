import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Appointment } from '../types/appointments.types'
import { RescheduleAppointmentForm } from './RescheduleAppointmentForm'

const { rescheduleAppointmentMock, useRescheduleAppointmentMock, useAvailableSlotsMock } = vi.hoisted(() => ({
  rescheduleAppointmentMock: vi.fn(),
  useRescheduleAppointmentMock: vi.fn(),
  useAvailableSlotsMock: vi.fn(),
}))

vi.mock('../hooks/useRescheduleAppointment', () => ({ useRescheduleAppointment: useRescheduleAppointmentMock }))
vi.mock('../hooks/useAvailableSlots', () => ({ useAvailableSlots: useAvailableSlotsMock }))

const APPOINTMENT: Appointment = {
  id: 'appointment-1',
  patientId: 'patient-1',
  patientFullName: 'Ada Lovelace',
  medicId: 'medic-1',
  medicFirstName: 'Grace',
  medicLastName: 'Hopper',
  specialtyId: 'specialty-1',
  specialtyName: 'Cardiología',
  date: '2026-03-10',
  startTime: '09:00:00',
  endTime: '09:30:00',
  status: 'scheduled',
}
const FUTURE_DATE = `${new Date().getFullYear() + 1}-03-10`
const OTHER_FUTURE_DATE = `${new Date().getFullYear() + 1}-03-11`

function mockDefaultHooks() {
  useRescheduleAppointmentMock.mockReturnValue({
    rescheduleAppointment: rescheduleAppointmentMock,
    isRescheduling: false,
    rescheduleError: null,
  })
  useAvailableSlotsMock.mockImplementation((medicId: string | null, specialtyId: string | null, date: string | null) => {
    if (medicId === APPOINTMENT.medicId && specialtyId === APPOINTMENT.specialtyId && date === FUTURE_DATE) {
      return { slots: ['09:00:00'], isLoading: false, loadError: null }
    }
    if (medicId === APPOINTMENT.medicId && specialtyId === APPOINTMENT.specialtyId && date === OTHER_FUTURE_DATE) {
      return { slots: ['10:00:00'], isLoading: false, loadError: null }
    }
    return { slots: [], isLoading: false, loadError: null }
  })
}

describe('RescheduleAppointmentForm', () => {
  beforeEach(() => {
    rescheduleAppointmentMock.mockReset()
    useRescheduleAppointmentMock.mockReset()
    useAvailableSlotsMock.mockReset()
    mockDefaultHooks()
  })

  describe('given no date has been chosen yet', () => {
    it('then the available-time picker is disabled', () => {
      // When
      render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={vi.fn()} onDismiss={vi.fn()} />)

      // Then
      expect(screen.getByRole('group', { name: /horario disponible/i })).toBeDisabled()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })
  })

  describe('given a slot was already selected for one date', () => {
    describe('when the date is changed to a different one', () => {
      it('then it resets the previously-selected start-time slot', async () => {
        // Given
        render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={vi.fn()} onDismiss={vi.fn()} />)
        const user = userEvent.setup()
        await user.type(screen.getByLabelText(/^fecha$/i), FUTURE_DATE)
        await user.click(screen.getByRole('radio', { name: '09:00' }))
        expect(screen.getByRole('radio', { name: '09:00' })).toBeChecked()

        // When
        await user.clear(screen.getByLabelText(/^fecha$/i))
        await user.type(screen.getByLabelText(/^fecha$/i), OTHER_FUTURE_DATE)

        // Then
        expect(screen.getByRole('radio', { name: '10:00' })).not.toBeChecked()
        await user.click(screen.getByRole('button', { name: /confirmar nuevo horario/i }))
        expect(await screen.findByText(/seleccioná un horario disponible/i)).toBeInTheDocument()
        expect(rescheduleAppointmentMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given the user picks a new date and slot', () => {
    describe('when the form is submitted', () => {
      it('then it reschedules the appointment with the mapped input', async () => {
        // Given
        const rescheduledAppointment: Appointment = { ...APPOINTMENT, date: FUTURE_DATE, startTime: '09:00:00' }
        rescheduleAppointmentMock.mockResolvedValue(rescheduledAppointment)
        const onRescheduled = vi.fn()
        render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={onRescheduled} onDismiss={vi.fn()} />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/^fecha$/i), FUTURE_DATE)
        expect(screen.getByRole('group', { name: /horario disponible/i })).toBeEnabled()
        await user.click(screen.getByRole('radio', { name: '09:00' }))
        await user.click(screen.getByRole('button', { name: /confirmar nuevo horario/i }))

        // Then
        await vi.waitFor(() => expect(rescheduleAppointmentMock).toHaveBeenCalled())
        expect(rescheduleAppointmentMock).toHaveBeenCalledWith(APPOINTMENT.id, {
          date: FUTURE_DATE,
          startTime: '09:00:00',
        })
        await vi.waitFor(() => expect(onRescheduled).toHaveBeenCalledWith(rescheduledAppointment))
      })
    })
  })

  describe('given the hook reports an APPOINTMENT_ALREADY_CANCELLED error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized already-cancelled message', () => {
        // Given
        useRescheduleAppointmentMock.mockReturnValue({
          rescheduleAppointment: rescheduleAppointmentMock,
          isRescheduling: false,
          rescheduleError: { code: 'APPOINTMENT_ALREADY_CANCELLED', message: 'Already cancelled.', status: 409 },
        })

        // When
        render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={vi.fn()} onDismiss={vi.fn()} />)

        // Then
        expect(screen.getByText(/este turno ya está cancelado/i)).toBeInTheDocument()
      })
    })
  })

  describe('given the hook reports an APPOINTMENT_NOT_FOUND error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized not-found message, distinct from the already-cancelled one', () => {
        // Given
        useRescheduleAppointmentMock.mockReturnValue({
          rescheduleAppointment: rescheduleAppointmentMock,
          isRescheduling: false,
          rescheduleError: { code: 'APPOINTMENT_NOT_FOUND', message: 'Not found.', status: 404 },
        })

        // When
        render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={vi.fn()} onDismiss={vi.fn()} />)

        // Then
        expect(screen.getByText(/este turno no existe/i)).toBeInTheDocument()
        expect(screen.queryByText(/este turno ya está cancelado/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('given the user clicks dismiss', () => {
    it('then onDismiss is called', async () => {
      // Given
      const onDismiss = vi.fn()
      render(<RescheduleAppointmentForm appointment={APPOINTMENT} onRescheduled={vi.fn()} onDismiss={onDismiss} />)
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('button', { name: /cancelar/i }))

      // Then
      expect(onDismiss).toHaveBeenCalled()
    })
  })
})
