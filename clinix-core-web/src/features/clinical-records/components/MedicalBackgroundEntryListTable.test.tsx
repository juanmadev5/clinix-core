import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE } from '../services/clinicalRecordErrorCodes'
import { MedicalBackgroundEntryListTable } from './MedicalBackgroundEntryListTable'

const { deactivateMedicalBackgroundEntryMock, useAuthMock } = vi.hoisted(() => ({
  deactivateMedicalBackgroundEntryMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { deactivateMedicalBackgroundEntry: deactivateMedicalBackgroundEntryMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = 'patient-1'

const ACTIVE_ENTRY = {
  id: 'entry-1',
  patientId: PATIENT_ID,
  type: 'allergy' as const,
  description: 'Penicillin allergy',
  authorId: 'author-1',
  createdAt: '2026-01-01T10:00:00Z',
  isActive: true,
}

const INACTIVE_ENTRY = { ...ACTIVE_ENTRY, id: 'entry-2', description: 'Resolved rash', isActive: false }

describe('MedicalBackgroundEntryListTable', () => {
  beforeEach(() => {
    deactivateMedicalBackgroundEntryMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given an already-inactive entry', () => {
    it('then it never renders a deactivate action for that row', () => {
      // Given
      render(
        <MedicalBackgroundEntryListTable
          patientId={PATIENT_ID}
          entries={[INACTIVE_ENTRY]}
          isLoading={false}
          onChanged={vi.fn()}
        />,
      )

      // Then
      expect(screen.queryByRole('button', { name: /desactivar/i })).not.toBeInTheDocument()
      expect(screen.getByText(/desactivado/i)).toBeInTheDocument()
    })
  })

  describe('given an active entry', () => {
    describe('when its deactivate action is clicked and the backend confirms the deactivation', () => {
      it('then it calls onChanged so the list is refetched', async () => {
        // Given
        deactivateMedicalBackgroundEntryMock.mockResolvedValue({ ...ACTIVE_ENTRY, isActive: false })
        const onChanged = vi.fn()
        render(
          <MedicalBackgroundEntryListTable
            patientId={PATIENT_ID}
            entries={[ACTIVE_ENTRY]}
            isLoading={false}
            onChanged={onChanged}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /desactivar/i }))
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^desactivar$/i }))

        // Then
        await vi.waitFor(() => expect(onChanged).toHaveBeenCalled())
        expect(deactivateMedicalBackgroundEntryMock).toHaveBeenCalledWith(PATIENT_ID, 'entry-1', 'fake-token')
      })
    })

    describe('when the backend rejects because the entry raced to already-deactivated', () => {
      it('then it shows a clear already-deactivated message and calls onChanged so the stale row refreshes', async () => {
        // Given
        deactivateMedicalBackgroundEntryMock.mockRejectedValue({
          code: MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE,
          message: 'Already deactivated.',
          status: 409,
        })
        const onChanged = vi.fn()
        render(
          <MedicalBackgroundEntryListTable
            patientId={PATIENT_ID}
            entries={[ACTIVE_ENTRY]}
            isLoading={false}
            onChanged={onChanged}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /desactivar/i }))
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /^desactivar$/i }))

        // Then
        expect(await screen.findByText(/ya está desactivado/i)).toBeInTheDocument()
        expect(onChanged).toHaveBeenCalledTimes(1)
      })
    })

    describe('when the confirmation is dismissed', () => {
      it('then it never deactivates the entry', async () => {
        // Given
        const onChanged = vi.fn()
        render(
          <MedicalBackgroundEntryListTable
            patientId={PATIENT_ID}
            entries={[ACTIVE_ENTRY]}
            isLoading={false}
            onChanged={onChanged}
          />,
        )
        const user = userEvent.setup()
        await user.click(screen.getByRole('button', { name: /desactivar/i }))

        // When
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /cancelar/i }))

        // Then
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(deactivateMedicalBackgroundEntryMock).not.toHaveBeenCalled()
        expect(onChanged).not.toHaveBeenCalled()
      })
    })
  })
})
