import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MEDIC_ALREADY_ATTENDING_CODE } from '../services/queueErrorCodes'
import type { MedicQueue } from '../types/queue.types'
import { MedicQueuePage } from './MedicQueuePage'

const { useMedicQueueMock, usePatientMock, showToastMock } = vi.hoisted(() => ({
  useMedicQueueMock: vi.fn(),
  usePatientMock: vi.fn(),
  showToastMock: vi.fn(),
}))

vi.mock('../hooks/useMedicQueue', () => ({ useMedicQueue: useMedicQueueMock }))
vi.mock('../../patients/hooks/usePatient', () => ({ usePatient: usePatientMock }))
vi.mock('../../../shared/ui/toastStore', () => ({ useShowToast: () => showToastMock }))

const PATIENT = {
  id: 'patient-1',
  fullName: 'Ada Lovelace',
  documentId: 'DNI-123',
  dateOfBirth: '1990-01-15',
  phone: null,
}

const WAITING_QUEUE: MedicQueue['waitingQueue'] = [
  { appointmentId: 'appointment-2', patientId: 'patient-2', patientFullName: 'Alan Turing', startTime: '09:30:00' },
  { appointmentId: 'appointment-3', patientId: 'patient-3', patientFullName: 'Grace Hopper', startTime: '10:00:00' },
]

function buildQueue(overrides: Partial<MedicQueue> = {}): MedicQueue {
  return {
    medicId: 'medic-1',
    medicFirstName: 'Barbara',
    medicLastName: 'Liskov',
    consultingRoomNumber: 12,
    currentPatient: null,
    waitingQueue: WAITING_QUEUE,
    ...overrides,
  }
}

function mockMedicQueue(overrides: Record<string, unknown> = {}) {
  const hookResult = {
    queue: buildQueue(),
    isLoading: false,
    loadError: null,
    callNextPatient: vi.fn().mockResolvedValue({
      appointmentId: 'appointment-2',
      patientId: 'patient-2',
      patientFullName: 'Alan Turing',
      startTime: '09:30:00',
    }),
    completeCurrentConsultation: vi.fn().mockResolvedValue({
      appointmentId: 'appointment-1',
      patientId: 'patient-1',
      patientFullName: 'Ada Lovelace',
      startTime: '09:00:00',
    }),
    isCallingNext: false,
    isCompleting: false,
    actionError: null,
    ...overrides,
  }
  useMedicQueueMock.mockReturnValue(hookResult)
  return hookResult
}

function renderPage() {
  return render(
    <MemoryRouter>
      <MedicQueuePage />
    </MemoryRouter>,
  )
}

describe('MedicQueuePage', () => {
  beforeEach(() => {
    useMedicQueueMock.mockReset()
    showToastMock.mockReset()
    usePatientMock.mockReturnValue({ patient: PATIENT, isLoading: false, loadError: null })
  })

  describe('given the médico is not attending anyone and patients are waiting', () => {
    it('then it lists the waiting patients in order with their times', () => {
      // Given
      mockMedicQueue()

      // When
      renderPage()

      // Then
      const items = screen.getAllByRole('listitem')
      expect(items[0]).toHaveTextContent('Alan Turing')
      expect(items[0]).toHaveTextContent('09:30')
      expect(items[1]).toHaveTextContent('Grace Hopper')
      expect(screen.getByText(/no estás atendiendo a nadie/i)).toBeInTheDocument()
    })

    describe('when "call next patient" is clicked', () => {
      it('then it calls the next patient and confirms with a toast', async () => {
        // Given
        const hookResult = mockMedicQueue()
        renderPage()
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /llamar al siguiente paciente/i }))

        // Then
        expect(hookResult.callNextPatient).toHaveBeenCalledTimes(1)
        expect(showToastMock).toHaveBeenCalledWith(expect.stringMatching(/alan turing/i))
      })
    })
  })

  describe('given the médico is attending a patient', () => {
    it('then "call next patient" is disabled and says why', () => {
      // Given
      mockMedicQueue({
        queue: buildQueue({
          currentPatient: { appointmentId: 'appointment-1', patientId: 'patient-1', patientFullName: 'Ada Lovelace' },
        }),
      })

      // When
      renderPage()

      // Then
      const callNextButton = screen.getByRole('button', { name: /llamar al siguiente paciente/i })
      expect(callNextButton).toBeDisabled()
      expect(callNextButton).toHaveAccessibleDescription(/finalizá la consulta actual/i)
    })

    it('then it links to the patient clinical record', () => {
      // Given
      mockMedicQueue({
        queue: buildQueue({
          currentPatient: { appointmentId: 'appointment-1', patientId: 'patient-1', patientFullName: 'Ada Lovelace' },
        }),
      })

      // When
      renderPage()

      // Then
      expect(screen.getByRole('link', { name: /historia clínica/i })).toHaveAttribute('href', '/patients/patient-1')
      expect(screen.getByText(/DNI-123/)).toBeInTheDocument()
    })

    describe('when "finish consultation" is clicked', () => {
      it('then it completes the consultation and confirms with a toast', async () => {
        // Given
        const hookResult = mockMedicQueue({
          queue: buildQueue({
            currentPatient: { appointmentId: 'appointment-1', patientId: 'patient-1', patientFullName: 'Ada Lovelace' },
          }),
        })
        renderPage()
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /finalizar consulta/i }))

        // Then
        expect(hookResult.completeCurrentConsultation).toHaveBeenCalledTimes(1)
        expect(showToastMock).toHaveBeenCalledWith(expect.stringMatching(/ada lovelace/i))
      })
    })
  })

  describe('given nobody is left waiting and nobody is being attended', () => {
    it('then it shows the end-of-day empty state and disables calling', () => {
      // Given
      mockMedicQueue({ queue: buildQueue({ waitingQueue: [] }) })

      // When
      renderPage()

      // Then
      expect(screen.getByText(/nadie en espera/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /llamar al siguiente paciente/i })).toBeDisabled()
    })
  })

  describe('given the last action failed with MEDIC_ALREADY_ATTENDING', () => {
    it('then it shows the friendly message for that code', () => {
      // Given
      mockMedicQueue({ actionError: { code: MEDIC_ALREADY_ATTENDING_CODE, message: 'x', status: 409 } })

      // When
      renderPage()

      // Then
      expect(screen.getByRole('alert')).toHaveTextContent(/ya estás atendiendo a un paciente/i)
    })
  })
})
