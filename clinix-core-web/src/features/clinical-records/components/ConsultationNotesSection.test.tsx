import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UNKNOWN_ERROR_CODE } from '../../../shared/errors/errorCodes'
import { PATIENT_ACCESS_DENIED_CODE } from '../services/clinicalRecordErrorCodes'
import { ConsultationNotesSection } from './ConsultationNotesSection'

const { listConsultationNotesMock, useAuthMock } = vi.hoisted(() => ({
  listConsultationNotesMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { listConsultationNotes: listConsultationNotesMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'

describe('ConsultationNotesSection', () => {
  beforeEach(() => {
    listConsultationNotesMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given the backend denies this médico access to the patient (403 PATIENT_ACCESS_DENIED)', () => {
    it('then it shows the access-denied message and hides the new-note action', async () => {
      // Given
      listConsultationNotesMock.mockRejectedValue({
        code: PATIENT_ACCESS_DENIED_CODE,
        message: 'Forbidden.',
        status: 403,
      })

      // When
      render(<ConsultationNotesSection patientId={PATIENT_ID} />)

      // Then
      expect(await screen.findByRole('alert')).toHaveTextContent(/no tenés acceso a la historia clínica/i)
      expect(screen.queryByRole('button', { name: /nueva nota/i })).not.toBeInTheDocument()
    })
  })

  describe('given the list call fails for any other reason', () => {
    it('then it shows the section-specific load error and keeps the new-note action available', async () => {
      // Given
      listConsultationNotesMock.mockRejectedValue({ code: UNKNOWN_ERROR_CODE, message: 'Boom.', status: 500 })

      // When
      render(<ConsultationNotesSection patientId={PATIENT_ID} />)

      // Then
      expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudieron cargar las notas de consulta/i)
      expect(screen.getByRole('button', { name: /nueva nota/i })).toBeInTheDocument()
    })
  })

  describe('given the list loaded', () => {
    describe('when the new-note action is clicked', () => {
      it('then it opens the create form in a dialog', async () => {
        // Given
        listConsultationNotesMock.mockResolvedValue({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 })
        render(<ConsultationNotesSection patientId={PATIENT_ID} />)
        const user = userEvent.setup()

        // When
        await user.click(await screen.findByRole('button', { name: /nueva nota/i }))

        // Then
        const dialog = screen.getByRole('dialog', { name: /registrar una nota de consulta/i })
        expect(within(dialog).getByRole('button', { name: /guardar nota/i })).toBeInTheDocument()
      })
    })
  })
})
