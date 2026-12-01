import { render, screen } from '@testing-library/react'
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
  medicId: 'medic-1',
  specialtyId: 'specialty-1',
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
          onReschedule={vi.fn()}
        />,
      )

      // Then
      expect(screen.getByRole('button', { name: /cancelar/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /reprogramar/i })).toBeInTheDocument()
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
            onReschedule={vi.fn()}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /cancelar/i }))

        // Then
        await vi.waitFor(() => expect(cancelAppointmentMock).toHaveBeenCalledWith(SCHEDULED_APPOINTMENT.id))
        await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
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
