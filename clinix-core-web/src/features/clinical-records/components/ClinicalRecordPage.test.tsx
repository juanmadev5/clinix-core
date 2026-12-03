import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calculateAgeInYears } from '../../../shared/utils/dates'
import { ClinicalRecordPage } from './ClinicalRecordPage'

const { getPatientMock } = vi.hoisted(() => ({ getPatientMock: vi.fn() }))

vi.mock('../../patients/services', () => ({
  patientsService: { getPatient: getPatientMock },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

vi.mock('./ConsultationNotesSection', () => ({
  ConsultationNotesSection: ({ patientId }: { patientId: string }) => <div>consultation-notes:{patientId}</div>,
}))
vi.mock('./PrescriptionsSection', () => ({
  PrescriptionsSection: ({ patientId }: { patientId: string }) => <div>prescriptions:{patientId}</div>,
}))
vi.mock('./MedicalBackgroundSection', () => ({
  MedicalBackgroundSection: ({ patientId }: { patientId: string }) => <div>medical-background:{patientId}</div>,
}))
vi.mock('./AttachmentsSection', () => ({
  AttachmentsSection: ({ patientId }: { patientId: string }) => <div>attachments:{patientId}</div>,
}))

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'
const PATIENT = { id: PATIENT_ID, fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }
const PATIENT_AGE = calculateAgeInYears(PATIENT.dateOfBirth)

/** A crafted link whose `:patientId`, once the router decodes `%2F`/`%3F`, would otherwise turn
 * a note save into an authenticated `POST /api/v1/appointments/<id>/complete`. */
const PATH_TRAVERSAL_PATIENT_SEGMENT = '..%2Fappointments%2F22222222-2222-2222-2222-222222222222%2Fcomplete%3F'

function renderAtPatientRoute(locationState?: unknown, patientSegment: string = PATIENT_ID) {
  return render(
    <MemoryRouter
      initialEntries={[{ pathname: `/patients/${patientSegment}`, state: locationState }]}
    >
      <Routes>
        <Route path="/patients/:patientId" element={<ClinicalRecordPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ClinicalRecordPage', () => {
  beforeEach(() => {
    getPatientMock.mockReset()
    getPatientMock.mockResolvedValue(PATIENT)
  })

  describe('given router state carries the patient (navigated from the patient list)', () => {
    it('then it shows the patient full name, document id and age without fetching the patient', () => {
      // When
      renderAtPatientRoute({ patient: PATIENT })

      // Then
      expect(screen.getByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument()
      expect(screen.getByText(`Documento DNI-123 · ${PATIENT_AGE} años`)).toBeInTheDocument()
      expect(getPatientMock).not.toHaveBeenCalled()
    })
  })

  describe('given router state is missing (e.g. a page refresh or a directly-typed URL)', () => {
    it('then it loads the patient by the URL id and shows it in the header', async () => {
      // When
      renderAtPatientRoute(undefined)

      // Then
      expect(await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument()
      expect(getPatientMock).toHaveBeenCalledWith(PATIENT_ID, 'fake-token')
    })
  })

  describe('given router state is missing and the patient does not exist', () => {
    it('then it says the patient does not exist', async () => {
      // Given
      getPatientMock.mockRejectedValue({ code: 'PATIENT_NOT_FOUND', message: 'Not found.', status: 404 })

      // When
      renderAtPatientRoute(undefined)

      // Then
      expect(await screen.findByText('Este paciente no existe.')).toBeInTheDocument()
    })
  })

  describe('given router state carries a different patient than the URL names', () => {
    it("then it never shows that other patient's name and loads the URL's patient instead", async () => {
      // Given
      const otherPatient = {
        id: '33333333-3333-3333-3333-333333333333',
        fullName: 'Grace Hopper',
        documentId: 'DNI-456',
        dateOfBirth: '1980-12-09',
        phone: null,
      }

      // When
      renderAtPatientRoute({ patient: otherPatient })

      // Then
      expect(await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument()
      expect(screen.queryByText(/Grace Hopper/)).not.toBeInTheDocument()
      expect(getPatientMock).toHaveBeenCalledWith(PATIENT_ID, 'fake-token')
    })
  })

  describe('given the page just rendered', () => {
    it('then the consultation-notes tab is active by default', () => {
      // When
      renderAtPatientRoute(undefined)

      // Then
      expect(screen.getByText(`consultation-notes:${PATIENT_ID}`)).toBeInTheDocument()
      expect(screen.queryByText(`prescriptions:${PATIENT_ID}`)).not.toBeInTheDocument()
    })
  })

  describe('given the URL patientId is not a UUID (e.g. a crafted path-traversal link)', () => {
    it('then it renders the invalid-link state, mounts no section, and makes no request', () => {
      // Given
      const fetchSpy = vi.spyOn(globalThis, 'fetch')

      // When
      renderAtPatientRoute(undefined, PATH_TRAVERSAL_PATIENT_SEGMENT)

      // Then
      expect(screen.getByRole('alert')).toHaveTextContent(/enlace de historia clínica no es válido/i)
      expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
      expect(screen.queryByText(/^consultation-notes:/)).not.toBeInTheDocument()
      expect(fetchSpy).not.toHaveBeenCalled()

      fetchSpy.mockRestore()
    })
  })

  describe('given the prescriptions tab is clicked', () => {
    it('then it switches the active panel to prescriptions and marks that tab selected', async () => {
      // Given
      renderAtPatientRoute(undefined)
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('tab', { name: /recetas/i }))

      // Then
      expect(screen.getByText(`prescriptions:${PATIENT_ID}`)).toBeInTheDocument()
      expect(screen.queryByText(`consultation-notes:${PATIENT_ID}`)).not.toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /recetas/i })).toHaveAttribute('aria-selected', 'true')
    })
  })
})
