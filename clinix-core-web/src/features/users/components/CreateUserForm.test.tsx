import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { USER_CREATION_NOT_ALLOWED_CODE } from '../services/userErrorCodes'
import { CreateUserForm } from './CreateUserForm'

const { createUserMock, useAuthMock, useCreateUserMock } = vi.hoisted(() => ({
  createUserMock: vi.fn(),
  useAuthMock: vi.fn(),
  useCreateUserMock: vi.fn(),
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

vi.mock('../hooks/useCreateUser', () => ({
  useCreateUser: useCreateUserMock,
}))

function mockUseCreateUser(overrides: Partial<ReturnType<typeof useCreateUserMock>> = {}) {
  useCreateUserMock.mockReturnValue({
    createUser: createUserMock,
    isCreating: false,
    createError: null,
    ...overrides,
  })
}

describe('CreateUserForm', () => {
  beforeEach(() => {
    createUserMock.mockReset()
    useAuthMock.mockReset()
    useCreateUserMock.mockReset()
    mockUseCreateUser()
  })

  describe('given the signed-in user is a sys_admin', () => {
    describe('when the form renders', () => {
      it('then the role select only offers admin and medic', () => {
        // Given
        useAuthMock.mockReturnValue({ user: { email: 'sysadmin@clinixcore.test', role: 'SysAdmin' } })

        // When
        render(<CreateUserForm onCreated={vi.fn()} />)

        // Then
        const roleOptions = screen.getAllByRole('option').filter((option) => (option as HTMLOptionElement).value !== '')
        expect(roleOptions.map((option) => (option as HTMLOptionElement).value)).toEqual(['Admin', 'Medic'])
      })
    })
  })

  describe('given the signed-in user is a medic', () => {
    describe('when the form renders', () => {
      it('then the role select only offers special', () => {
        // Given
        useAuthMock.mockReturnValue({ user: { email: 'medic1@clinixcore.test', role: 'Medic' } })

        // When
        render(<CreateUserForm onCreated={vi.fn()} />)

        // Then
        const roleOptions = screen.getAllByRole('option').filter((option) => (option as HTMLOptionElement).value !== '')
        expect(roleOptions.map((option) => (option as HTMLOptionElement).value)).toEqual(['Special'])
      })
    })
  })

  describe('given the signed-in user has no creatable role (should never reach this screen)', () => {
    describe('when the form renders', () => {
      it('then it shows a message instead of the form', () => {
        // Given
        useAuthMock.mockReturnValue({ user: { email: 'reception1@clinixcore.test', role: 'Reception' } })

        // When
        render(<CreateUserForm onCreated={vi.fn()} />)

        // Then
        expect(screen.queryByRole('button', { name: /crear cuenta/i })).not.toBeInTheDocument()
      })
    })
  })

  describe('given valid data for an admin creating another admin', () => {
    describe('when the form is submitted', () => {
      it('then it calls createUser with the mapped input and reports the created account', async () => {
        // Given
        useAuthMock.mockReturnValue({ user: { email: 'admin1@clinixcore.test', role: 'Admin' } })
        const createdAccount = {
          id: 'user-1',
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.test',
          role: 'Admin',
        }
        createUserMock.mockResolvedValue(createdAccount)
        const onCreated = vi.fn()
        render(<CreateUserForm onCreated={onCreated} />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/nombre/i), 'Ada')
        await user.type(screen.getByLabelText(/apellido/i), 'Lovelace')
        await user.type(screen.getByLabelText(/correo electrónico/i), 'ada@clinixcore.test')
        await user.type(screen.getByLabelText(/contraseña/i), 'Sup3rSecret!')
        await user.selectOptions(screen.getByLabelText(/^rol$/i), 'Admin')
        await user.click(screen.getByRole('button', { name: /crear cuenta/i }))

        // Then
        await vi.waitFor(() => expect(createUserMock).toHaveBeenCalled())
        expect(createUserMock).toHaveBeenCalledWith({
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@clinixcore.test',
          password: 'Sup3rSecret!',
          role: 'Admin',
        })
        await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith(createdAccount))
      })
    })
  })

  describe('given the hook reports a USER_CREATION_NOT_ALLOWED error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized not-allowed message', () => {
        // Given
        useAuthMock.mockReturnValue({ user: { email: 'admin1@clinixcore.test', role: 'Admin' } })
        mockUseCreateUser({
          createError: { code: USER_CREATION_NOT_ALLOWED_CODE, message: 'Not allowed.', status: 403 },
        })

        // When
        render(<CreateUserForm onCreated={vi.fn()} />)

        // Then
        expect(screen.getByText(/no podés crear una cuenta con ese rol/i)).toBeInTheDocument()
      })
    })
  })
})
