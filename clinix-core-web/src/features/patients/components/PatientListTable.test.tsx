import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role } from '../../auth/types/auth.types'
import { PatientListTable } from './PatientListTable'

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }))

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))

const PATIENT = { id: 'patient-1', fullName: 'Ada Lovelace', documentId: 'DNI-123', dateOfBirth: '1990-01-15', phone: null }

/** Stands in for the historia clínica screen, exposing the router state the link navigated with. */
function RoutedPatientProbe() {
  const location = useLocation()
  const routedPatient = (location.state as { patient?: typeof PATIENT } | null)?.patient
  return <p>routed-patient:{JSON.stringify(routedPatient)}</p>
}

function signInAs(role: Role) {
  useAuthMock.mockReturnValue({ user: { id: 'user-1', email: 'user@clinixcore.local', role } })
}

function renderTable() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<PatientListTable patients={[PATIENT]} isLoading={false} />} />
        <Route path="/patients/:patientId" element={<RoutedPatientProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PatientListTable', () => {
  beforeEach(() => {
    useAuthMock.mockReset()
  })

  describe.each<Role>(['Reception', 'Admin', 'SysAdmin', 'Display'])('given the signed-in user is %s', (role) => {
    it('then it never renders a historia clínica link for any row', () => {
      // Given
      signInAs(role)

      // When
      renderTable()

      // Then
      expect(screen.queryByRole('link', { name: /historia clínica/i })).not.toBeInTheDocument()
    })
  })

  describe('given the signed-in user is medic', () => {
    it('then it renders a historia clínica link pointing at that patient', () => {
      // Given
      signInAs('Medic')

      // When
      renderTable()

      // Then
      const link = screen.getByRole('link', { name: /historia clínica/i })
      expect(link).toHaveAttribute('href', '/patients/patient-1')
    })
  })

  describe('given the signed-in user is special', () => {
    it('then it renders a historia clínica link pointing at that patient', () => {
      // Given
      signInAs('Special')

      // When
      renderTable()

      // Then
      expect(screen.getByRole('link', { name: /historia clínica/i })).toHaveAttribute('href', '/patients/patient-1')
    })
  })

  describe('given a medic clicks the historia clínica link', () => {
    it('then it navigates carrying that exact patient in router state', async () => {
      // Given
      signInAs('Medic')
      renderTable()
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('link', { name: /historia clínica/i }))

      // Then
      expect(screen.getByText(`routed-patient:${JSON.stringify(PATIENT)}`)).toBeInTheDocument()
    })
  })
})
