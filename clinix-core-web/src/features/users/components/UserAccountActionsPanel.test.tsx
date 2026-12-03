import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UserAccountActionsPanel } from './UserAccountActionsPanel'

const { deactivateMock, reactivateMock, resetPasswordMock, canManageMock, needsStepUpMock, useUserAccountActionsMock } =
  vi.hoisted(() => ({
    deactivateMock: vi.fn(),
    reactivateMock: vi.fn(),
    resetPasswordMock: vi.fn(),
    canManageMock: vi.fn(),
    needsStepUpMock: vi.fn(),
    useUserAccountActionsMock: vi.fn(),
  }))

vi.mock('../hooks/useUserAccountActions', () => ({
  useUserAccountActions: useUserAccountActionsMock,
}))

function mockUseUserAccountActions(overrides: Partial<ReturnType<typeof useUserAccountActionsMock>> = {}) {
  useUserAccountActionsMock.mockReturnValue({
    deactivate: deactivateMock,
    reactivate: reactivateMock,
    resetPassword: resetPasswordMock,
    canManage: canManageMock,
    needsStepUpReauthentication: needsStepUpMock,
    isSubmitting: false,
    actionError: null,
    ...overrides,
  })
}

const ACTIVE_ADMIN_ACCOUNT = {
  id: 'target-admin',
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@clinixcore.test',
  role: 'Admin' as const,
  isActive: true,
}

const INACTIVE_MEDIC_ACCOUNT = {
  id: 'target-medic',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@clinixcore.test',
  role: 'Medic' as const,
  isActive: false,
}

describe('UserAccountActionsPanel', () => {
  beforeEach(() => {
    deactivateMock.mockReset()
    reactivateMock.mockReset()
    resetPasswordMock.mockReset()
    canManageMock.mockReset()
    needsStepUpMock.mockReset()
    useUserAccountActionsMock.mockReset()
  })

  describe('given the signed-in user may not manage the target account', () => {
    describe('when the panel renders', () => {
      it('then it shows a not-allowed message and no action buttons', () => {
        // Given
        canManageMock.mockReturnValue(false)
        mockUseUserAccountActions()

        // When
        render(
          <UserAccountActionsPanel
            account={ACTIVE_ADMIN_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={vi.fn()}
          />,
        )

        // Then
        expect(screen.getByText(/no podés gestionar esta cuenta/i)).toBeInTheDocument()
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
      })
    })
  })

  describe('given an admin acting on another active admin account', () => {
    describe('when the panel renders', () => {
      it('then it shows the step-up password field and a deactivate button', () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(true)
        mockUseUserAccountActions()

        // When
        render(
          <UserAccountActionsPanel
            account={ACTIVE_ADMIN_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={vi.fn()}
          />,
        )

        // Then
        expect(screen.getByLabelText(/tu contraseña actual/i)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /desactivar cuenta/i })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /reactivar cuenta/i })).not.toBeInTheDocument()
      })
    })
  })

  describe('given an admin acting on an inactive medic account', () => {
    describe('when the panel renders', () => {
      it('then it hides the step-up field and shows a reactivate button', () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(false)
        mockUseUserAccountActions()

        // When
        render(
          <UserAccountActionsPanel
            account={INACTIVE_MEDIC_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={vi.fn()}
          />,
        )

        // Then
        expect(screen.queryByLabelText(/tu contraseña actual/i)).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: /reactivar cuenta/i })).toBeInTheDocument()
      })
    })
  })

  describe('given the step-up password field is shown', () => {
    describe('when deactivate is clicked after entering the password', () => {
      it('then it forwards the entered password to deactivate', async () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(true)
        deactivateMock.mockResolvedValue({ ...ACTIVE_ADMIN_ACCOUNT, isActive: false })
        mockUseUserAccountActions()
        render(
          <UserAccountActionsPanel
            account={ACTIVE_ADMIN_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={vi.fn()}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/tu contraseña actual/i), 'my-own-password')
        await user.click(screen.getByRole('button', { name: /desactivar cuenta/i }))
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /desactivar cuenta/i }))

        // Then
        await vi.waitFor(() =>
          expect(deactivateMock).toHaveBeenCalledWith(ACTIVE_ADMIN_ACCOUNT, 'my-own-password'),
        )
      })
    })

    describe('when deactivate is clicked but the confirmation is dismissed', () => {
      it('then it never deactivates the account', async () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(true)
        mockUseUserAccountActions()
        render(
          <UserAccountActionsPanel
            account={ACTIVE_ADMIN_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={vi.fn()}
          />,
        )
        const user = userEvent.setup()
        await user.type(screen.getByLabelText(/tu contraseña actual/i), 'my-own-password')
        await user.click(screen.getByRole('button', { name: /desactivar cuenta/i }))

        // When
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /cancelar/i }))

        // Then
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(deactivateMock).not.toHaveBeenCalled()
      })
    })

    describe('when reset password is confirmed', () => {
      it('then it forwards the entered password and reports the reset', async () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(true)
        const resetResult = { ...ACTIVE_ADMIN_ACCOUNT, passwordResetAt: '2026-12-02T10:00:00Z' }
        resetPasswordMock.mockResolvedValue(resetResult)
        mockUseUserAccountActions()
        const onPasswordReset = vi.fn()
        render(
          <UserAccountActionsPanel
            account={ACTIVE_ADMIN_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={vi.fn()}
            onPasswordReset={onPasswordReset}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/tu contraseña actual/i), 'my-own-password')
        await user.click(screen.getByRole('button', { name: /resetear contraseña/i }))
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /resetear contraseña/i }))

        // Then
        await vi.waitFor(() =>
          expect(resetPasswordMock).toHaveBeenCalledWith(ACTIVE_ADMIN_ACCOUNT, 'my-own-password'),
        )
        await vi.waitFor(() => expect(onPasswordReset).toHaveBeenCalledWith(resetResult))
      })
    })
  })

  describe('given deactivate succeeds', () => {
    describe('when the button is clicked', () => {
      it('then it reports the updated status', async () => {
        // Given
        canManageMock.mockReturnValue(true)
        needsStepUpMock.mockReturnValue(false)
        const updatedStatus = { ...INACTIVE_MEDIC_ACCOUNT, isActive: true }
        reactivateMock.mockResolvedValue(updatedStatus)
        mockUseUserAccountActions()
        const onStatusChanged = vi.fn()
        render(
          <UserAccountActionsPanel
            account={INACTIVE_MEDIC_ACCOUNT}
            lastPasswordReset={null}
            onStatusChanged={onStatusChanged}
            onPasswordReset={vi.fn()}
          />,
        )
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /reactivar cuenta/i }))

        // Then
        await vi.waitFor(() => expect(onStatusChanged).toHaveBeenCalledWith(updatedStatus))
      })
    })
  })
})
