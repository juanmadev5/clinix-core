import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppointmentListTable } from './AppointmentListTable'

const { cancelAppointmentMock, useCancelAppointmentMock } = vi.hoisted(() => ({
  cancelAppointmentMock: vi.fn(),
  useCancelAppointmentMock: vi.fn(),
}))

vi.mock('../hooks/useCancelAppointment', () => ({ useCancelAppointment: useCancelAppointmentMock }))

function mockUseCancelAppointment(overrides: Partial<ReturnType<typeof useCancelAppointmentMock>> = {}) {
  useCancelAppointmentMock.mockReturnValue({
    cancelAppointment: cancelAppointmentMock,
    isCancelling: false,
    cancelError: null,
    ...overrides,
  })
}

const SCHEDULED_APPOINTMENT = {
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
  status: 'scheduled' as const,
}

const CANCELLED_APPOINTMENT = { ...SCHEDULED_APPOINTMENT, id: 'appointment-2', status: 'cancelled' as const }

describe('AppointmentListTable', () => {
  beforeEach(() => {
    cancelAppointmentMock.mockReset()
    useCancelAppointmentMock.mockReset()
    mockUseCancelAppointment()
  })

  describe('given a scheduled appointment', () => {
    it('then it shows cancel and reschedule actions for that row', () => {
      // When
      render(
        <AppointmentListTable
          appointments={[SCHEDULED_APPOINTMENT]}
          isLoading={false}
          onChanged={vi.fn()}
          canManageAppointments
          onReschedule={vi.fn()}
        />,
      )

      // Then
      expect(screen.getByRole('button', { name: /cancelar/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /reprogramar/i })).toBeInTheDocument()
    })
  })

  it('hides mutation actions for a read-only agenda with scheduled appointments', () => {
    render(
      <AppointmentListTable
        appointments={[SCHEDULED_APPOINTMENT]}
        isLoading={false}
        canManageAppointments={false}
        onChanged={vi.fn()}
        onReschedule={vi.fn()}
      />,
    )

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancelar|reprogramar/i })).not.toBeInTheDocument()
  })

  describe('given an appointment with resolved names', () => {
    it('then it shows the patient, médico and specialty names instead of ids', () => {
      // When
      render(
        <AppointmentListTable
          appointments={[SCHEDULED_APPOINTMENT]}
          isLoading={false}
          onChanged={vi.fn()}
          canManageAppointments
          onReschedule={vi.fn()}
        />,
      )

      // Then
      expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
      expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
      expect(screen.getByText('Cardiología')).toBeInTheDocument()
      expect(screen.queryByText('patient-1')).not.toBeInTheDocument()
    })
  })

  describe('given a cancelled appointment', () => {
    it('then it shows no actions for that row', () => {
      // When
      render(
        <AppointmentListTable
          appointments={[CANCELLED_APPOINTMENT]}
          isLoading={false}
          onChanged={vi.fn()}
          canManageAppointments
          onReschedule={vi.fn()}
        />,
      )

      // Then
      expect(screen.queryByRole('button', { name: /cancelar/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /reprogramar/i })).not.toBeInTheDocument()
    })
  })

  describe('given cancel is clicked', () => {
    describe('when it succeeds', () => {
      it('then it calls onChanged so the page refetches', async () => {
        // Given
        cancelAppointmentMock.mockResolvedValue({ ...SCHEDULED_APPOINTMENT, status: 'cancelled' })
        const onChanged = vi.fn()
        render(
          <AppointmentListTable
            appointments={[SCHEDULED_APPOINTMENT]}
            isLoading={false}
            onChanged={onChanged}
            canManageAppointments
            onReschedule={vi.fn()}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /cancelar/i }))
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /cancelar turno/i }))

        // Then
        await vi.waitFor(() => expect(cancelAppointmentMock).toHaveBeenCalledWith(SCHEDULED_APPOINTMENT.id))
        await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
      })
    })

    describe('when the confirmation is dismissed', () => {
      it('then it never cancels the appointment', async () => {
        // Given
        const onChanged = vi.fn()
        render(
          <AppointmentListTable
            appointments={[SCHEDULED_APPOINTMENT]}
            isLoading={false}
            onChanged={onChanged}
            canManageAppointments
            onReschedule={vi.fn()}
          />,
        )
        const user = userEvent.setup()
        await user.click(screen.getByRole('button', { name: /cancelar/i }))

        // When
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /volver/i }))

        // Then
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(cancelAppointmentMock).not.toHaveBeenCalled()
        expect(onChanged).not.toHaveBeenCalled()
      })
    })

    describe('when the backend reports APPOINTMENT_ALREADY_CANCELLED', () => {
      it('then it shows the already-cancelled message and never calls onChanged', () => {
        // Given
        mockUseCancelAppointment({
          cancelError: { code: 'APPOINTMENT_ALREADY_CANCELLED', message: 'Already cancelled.', status: 409 },
        })
        const onChanged = vi.fn()

        // When
        render(
          <AppointmentListTable
            appointments={[SCHEDULED_APPOINTMENT]}
            isLoading={false}
            onChanged={onChanged}
            canManageAppointments
            onReschedule={vi.fn()}
          />,
        )

        // Then
        expect(screen.getByText(/ya está cancelado/i)).toBeInTheDocument()
        expect(onChanged).not.toHaveBeenCalled()
      })
    })
  })

  describe('given reschedule is clicked', () => {
    it('then it reports the appointment to reschedule', async () => {
      // Given
      const onReschedule = vi.fn()
      render(
        <AppointmentListTable
          appointments={[SCHEDULED_APPOINTMENT]}
          isLoading={false}
          onChanged={vi.fn()}
          canManageAppointments
          onReschedule={onReschedule}
        />,
      )
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('button', { name: /reprogramar/i }))

      // Then
      expect(onReschedule).toHaveBeenCalledWith(SCHEDULED_APPOINTMENT)
    })
  })
})
