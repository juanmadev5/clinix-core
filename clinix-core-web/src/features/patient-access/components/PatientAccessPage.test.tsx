import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PatientAccessPage } from './PatientAccessPage'

const { lookupPatientMock, listGrantsMock, grantAccessMock, revokeAccessMock, listUsersMock } = vi.hoisted(() => ({
  lookupPatientMock: vi.fn(),
  listGrantsMock: vi.fn(),
  grantAccessMock: vi.fn(),
  revokeAccessMock: vi.fn(),
  listUsersMock: vi.fn(),
}))

vi.mock('../services', () => ({
  patientAccessService: {
    lookupPatient: lookupPatientMock,
    listGrants: listGrantsMock,
    grantAccess: grantAccessMock,
    revokeAccess: revokeAccessMock,
  },
}))
vi.mock('../../users/services', () => ({
  usersService: { listUsers: listUsersMock },
}))
vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'fake-token' }),
}))

const PATIENT = { patientId: 'patient-1', fullName: 'Ada Lovelace' }
const GRACE_GRANT = {
  patientId: PATIENT.patientId,
  granteeUserId: 'special-1',
  granteeFirstName: 'Grace',
  granteeLastName: 'Hopper',
  granteeRole: 'Special' as const,
  grantedBy: 'admin-1',
  grantedAt: '2026-12-01T10:00:00Z',
}
const ALAN_ACCOUNT = { id: 'medic-1', firstName: 'Alan', lastName: 'Turing', email: 'alan@clinixcore.test', role: 'Medic', isActive: true }
const GRACE_ACCOUNT = { id: 'special-1', firstName: 'Grace', lastName: 'Hopper', email: 'grace@clinixcore.test', role: 'Special', isActive: true }

function pageOf<TItem>(items: TItem[]) {
  return { items, page: 1, pageSize: 20, totalCount: items.length, totalPages: items.length > 0 ? 1 : 0 }
}

async function lookUpAda(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/documento del paciente/i), 'DNI-123')
  await user.click(screen.getByRole('button', { name: /buscar paciente/i }))
}

describe('PatientAccessPage', () => {
  beforeEach(() => {
    lookupPatientMock.mockReset()
    listGrantsMock.mockReset()
    grantAccessMock.mockReset()
    revokeAccessMock.mockReset()
    listUsersMock.mockReset()
    lookupPatientMock.mockResolvedValue(PATIENT)
    listGrantsMock.mockResolvedValue(pageOf([GRACE_GRANT]))
    listUsersMock.mockImplementation(async (filters: { role: string }) =>
      pageOf([ALAN_ACCOUNT, GRACE_ACCOUNT].filter((account) => account.role === filters.role)),
    )
  })

  describe('given the page just opened', () => {
    it('then it states the admin never sees clinical data and shows no patient yet', () => {
      // When
      render(<PatientAccessPage />)

      // Then
      expect(screen.getByText(/nunca ves el contenido de las historias clínicas/i)).toBeInTheDocument()
      expect(listGrantsMock).not.toHaveBeenCalled()
    })
  })

  describe('given the admin looks up a registered document id', () => {
    it("then it shows the patient's name and their current grants", async () => {
      // Given
      render(<PatientAccessPage />)
      const user = userEvent.setup()

      // When
      await lookUpAda(user)

      // Then
      expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
      expect(await screen.findByText('Grace Hopper')).toBeInTheDocument()
      expect(lookupPatientMock).toHaveBeenCalledWith('DNI-123', 'fake-token')
      expect(listGrantsMock).toHaveBeenCalledWith(PATIENT.patientId, 1, 20, 'fake-token')
    })
  })

  describe('given the lookup is rate limited', () => {
    it('then it asks the admin to wait instead of reporting a failure', async () => {
      // Given
      lookupPatientMock.mockRejectedValue({ code: 'RATE_LIMIT_EXCEEDED', message: 'Too many.', status: 429 })
      render(<PatientAccessPage />)
      const user = userEvent.setup()

      // When
      await lookUpAda(user)

      // Then
      expect(await screen.findByText(/esperá un minuto/i)).toBeInTheDocument()
    })
  })

  describe('given a found patient', () => {
    describe('when the admin grants access to another account', () => {
      it('then the picker leaves out accounts that already have access, and the list is refreshed', async () => {
        // Given
        grantAccessMock.mockResolvedValue({ ...GRACE_GRANT, granteeUserId: ALAN_ACCOUNT.id, granteeFirstName: 'Alan', granteeLastName: 'Turing' })
        render(<PatientAccessPage />)
        const user = userEvent.setup()
        await lookUpAda(user)
        await screen.findByText('Grace Hopper')

        // When
        await user.click(screen.getByRole('button', { name: /dar acceso/i }))
        const dialog = await screen.findByRole('dialog')
        const granteeSelect = await within(dialog).findByLabelText(/cuenta/i)
        expect(within(granteeSelect).queryByRole('option', { name: /hopper/i })).not.toBeInTheDocument()
        await user.selectOptions(granteeSelect, ALAN_ACCOUNT.id)
        await user.click(within(dialog).getByRole('button', { name: /^dar acceso$/i }))

        // Then
        await waitFor(() => expect(grantAccessMock).toHaveBeenCalledWith(PATIENT.patientId, ALAN_ACCOUNT.id, 'fake-token'))
        await waitFor(() => expect(listGrantsMock).toHaveBeenCalledTimes(2))
      })
    })

    describe('when the admin revokes a grant and confirms', () => {
      it('then it revokes that grantee and refreshes the list', async () => {
        // Given
        revokeAccessMock.mockResolvedValue(undefined)
        render(<PatientAccessPage />)
        const user = userEvent.setup()
        await lookUpAda(user)
        await screen.findByText('Grace Hopper')

        // When
        await user.click(screen.getByRole('button', { name: /quitar acceso de grace hopper/i }))
        const confirmDialog = await screen.findByRole('alertdialog')
        await user.click(within(confirmDialog).getByRole('button', { name: /quitar acceso/i }))

        // Then
        await waitFor(() => expect(revokeAccessMock).toHaveBeenCalledWith(PATIENT.patientId, 'special-1', 'fake-token'))
        await waitFor(() => expect(listGrantsMock).toHaveBeenCalledTimes(2))
      })
    })
  })
})
