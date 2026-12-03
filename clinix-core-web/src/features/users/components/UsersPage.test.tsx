import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UsersPage } from './UsersPage'

const { useAuthMock, useUserListMock, useCreateUserMock, useUserAccountActionsMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useUserListMock: vi.fn(),
  useCreateUserMock: vi.fn(),
  useUserAccountActionsMock: vi.fn(),
}))

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../hooks/useUserList', () => ({ useUserList: useUserListMock }))
vi.mock('../hooks/useCreateUser', () => ({ useCreateUser: useCreateUserMock }))
vi.mock('../hooks/useUserAccountActions', () => ({ useUserAccountActions: useUserAccountActionsMock }))

const ADMIN_ACCOUNT = {
  id: 'admin-1',
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@clinixcore.test',
  role: 'Admin' as const,
  isActive: true,
}

const MEDIC_ACCOUNT = {
  id: 'medic-1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@clinixcore.test',
  role: 'Medic' as const,
  isActive: false,
}

function mockHooks() {
  useAuthMock.mockReturnValue({ user: { email: 'admin0@clinixcore.test', role: 'Admin' } })
  useUserListMock.mockReturnValue({
    accounts: [ADMIN_ACCOUNT, MEDIC_ACCOUNT],
    page: 1,
    totalPages: 1,
    totalCount: 2,
    isLoading: false,
    listError: null,
    roleFilter: undefined,
    isActiveFilter: undefined,
    setRoleFilter: vi.fn(),
    setIsActiveFilter: vi.fn(),
    setPage: vi.fn(),
    refetch: vi.fn(),
  })
  useCreateUserMock.mockReturnValue({ createUser: vi.fn(), isCreating: false, createError: null })
  useUserAccountActionsMock.mockReturnValue({
    deactivate: vi.fn(),
    reactivate: vi.fn(),
    resetPassword: vi.fn(),
    canManage: () => true,
    needsStepUpReauthentication: () => false,
    isSubmitting: false,
    actionError: null,
  })
}

describe('UsersPage', () => {
  beforeEach(() => {
    useAuthMock.mockReset()
    useUserListMock.mockReset()
    useCreateUserMock.mockReset()
    useUserAccountActionsMock.mockReset()
    mockHooks()
  })

  describe('given the accounts list has rendered', () => {
    describe('when no row has been selected yet', () => {
      it('then it shows no management panel', () => {
        // Given / When
        render(<UsersPage />)

        // Then
        expect(screen.queryByRole('button', { name: /desactivar cuenta/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /reactivar cuenta/i })).not.toBeInTheDocument()
      })
    })

    describe('when the inactive medic row is clicked', () => {
      it('then it opens the management panel for that exact account', async () => {
        // Given
        render(<UsersPage />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('row', { name: /ada lovelace/i }))

        // Then
        expect(screen.getByRole('dialog', { name: /gestionar cuenta/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /reactivar cuenta/i })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /desactivar cuenta/i })).not.toBeInTheDocument()
      })
    })

    describe('when the panel is closed and a different account is managed afterwards', () => {
      it('then it opens the panel for the newly selected account', async () => {
        // Given
        render(<UsersPage />)
        const user = userEvent.setup()
        await user.click(screen.getByRole('row', { name: /ada lovelace/i }))
        expect(screen.getByRole('button', { name: /reactivar cuenta/i })).toBeInTheDocument()
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cerrar/i }))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

        // When
        await user.click(screen.getByRole('button', { name: /gestionar la cuenta de grace hopper/i }))

        // Then
        expect(screen.getByRole('button', { name: /desactivar cuenta/i })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /reactivar cuenta/i })).not.toBeInTheDocument()
      })
    })
  })

  describe('given the signed-in user is a medic (sees only its own special accounts)', () => {
    it('then the role filter is not shown, since it would be meaningless', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { email: 'medic1@clinixcore.test', role: 'Medic' } })

      // When
      render(<UsersPage />)

      // Then
      expect(screen.queryByLabelText(/filtrar por rol/i)).not.toBeInTheDocument()
    })
  })

  describe('given the signed-in user is an admin (sees every account)', () => {
    it('then the role filter is shown', () => {
      // Given / When
      render(<UsersPage />)

      // Then
      expect(screen.getByLabelText(/filtrar por rol/i)).toBeInTheDocument()
    })
  })
})
