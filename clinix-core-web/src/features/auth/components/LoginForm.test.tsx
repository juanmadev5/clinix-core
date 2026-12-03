import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTE_PATHS } from '../../../app/routePaths'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { LoginForm } from './LoginForm'

const { loginMock, useAuthMock, navigateMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  useAuthMock: vi.fn(),
  navigateMock: vi.fn(),
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

function mockUseAuth(overrides: Partial<ReturnType<typeof useAuthMock>> = {}) {
  useAuthMock.mockReturnValue({
    user: null,
    isAuthenticated: false,
    isLoggingIn: false,
    loginError: null,
    login: loginMock,
    logout: vi.fn(),
    ...overrides,
  })
}

describe('LoginForm', () => {
  beforeEach(() => {
    loginMock.mockReset()
    useAuthMock.mockReset()
    navigateMock.mockReset()
    mockUseAuth()
  })

  describe('given both fields are left empty', () => {
    describe('when the form is submitted', () => {
      it('then it shows required-field errors and never calls login', async () => {
        // Given
        render(<LoginForm />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

        // Then
        expect(await screen.findByText(/el correo electrónico es obligatorio/i)).toBeInTheDocument()
        expect(screen.getByText(/la contraseña es obligatoria/i)).toBeInTheDocument()
        expect(loginMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given an email with no @ sign', () => {
    describe('when the form is submitted', () => {
      it('then it shows an invalid-email error and never calls login', async () => {
        // Given
        render(<LoginForm />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/correo electrónico/i), 'not-an-email')
        await user.type(screen.getByLabelText(/^contraseña$/i), 'Medic123!')
        await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

        // Then
        expect(await screen.findByText(/ingresá un correo electrónico válido/i)).toBeInTheDocument()
        expect(loginMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given a valid email and a non-empty password', () => {
    describe('when the form is submitted', () => {
      it('then it calls login with the entered credentials', async () => {
        // Given
        render(<LoginForm />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/correo electrónico/i), 'medic@clinixcore.test')
        await user.type(screen.getByLabelText(/^contraseña$/i), 'Medic123!')
        await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

        // Then
        await screen.findByRole('button', { name: /iniciar sesión/i })
        expect(loginMock).toHaveBeenCalledWith({
          email: 'medic@clinixcore.test',
          password: 'Medic123!',
        })
      })
    })
  })

  describe('given login resolves successfully', () => {
    describe('when the form is submitted', () => {
      it('then it navigates to the home route', async () => {
        // Given
        loginMock.mockResolvedValue(true)
        render(<LoginForm />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/correo electrónico/i), 'medic@clinixcore.test')
        await user.type(screen.getByLabelText(/^contraseña$/i), 'Medic123!')
        await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

        // Then
        await vi.waitFor(() => {
          expect(navigateMock).toHaveBeenCalledWith(ROUTE_PATHS.home)
        })
      })
    })
  })

  describe('given login fails', () => {
    describe('when the form is submitted', () => {
      it('then it never navigates', async () => {
        // Given
        loginMock.mockResolvedValue(false)
        render(<LoginForm />)
        const user = userEvent.setup()

        // When
        await user.type(screen.getByLabelText(/correo electrónico/i), 'medic@clinixcore.test')
        await user.type(screen.getByLabelText(/^contraseña$/i), 'Medic123!')
        await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

        // Then
        await screen.findByRole('button', { name: /iniciar sesión/i })
        expect(navigateMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given the auth hook reports an INVALID_CREDENTIALS error', () => {
    describe('when the form is rendered', () => {
      it('then it shows the localized invalid-credentials message', () => {
        // Given
        mockUseAuth({
          loginError: {
            code: INVALID_CREDENTIALS_CODE,
            message: 'Invalid email or password.',
            status: 401,
          },
        })

        // When
        render(<LoginForm />)

        // Then
        expect(screen.getByText(/correo electrónico o contraseña incorrectos/i)).toBeInTheDocument()
      })
    })
  })
})
