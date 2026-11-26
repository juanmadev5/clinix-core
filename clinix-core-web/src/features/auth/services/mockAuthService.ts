import type { AppError, AppErrorFieldError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { sleep } from '../../../shared/lib/sleep'
import { MAXIMUM_PASSWORD_LENGTH } from '../authValidationRules'
import type { AuthSession, LoginCredentials, LoginResponseDto, Role } from '../types/auth.types'
import { INVALID_CREDENTIALS_CODE } from './authErrorCodes'
import type { AuthService } from './authService'
import { mapLoginResponseToSession } from './authMapper'
import { createMockAccessToken } from './mockJwt'

const MOCK_NETWORK_DELAY_MS = 400
const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface MockAccountFixture {
  email: string
  password: string
  role: Role
  isActive: boolean
}

/**
 * Fake accounts - one per institution role this app supports (sys_admin/admin/medic/special/
 * reception/display), plus one deactivated account so the "deactivated account" 401 case
 * (identical response shape to a wrong password, per the real login endpoint's documented
 * non-enumeration guarantee) is exercised too. Never used beyond local development.
 */
const MOCK_ACCOUNTS: readonly MockAccountFixture[] = [
  { email: 'sysadmin@clinixcore.test', password: 'SysAdmin123!', role: 'SysAdmin', isActive: true },
  { email: 'admin@clinixcore.test', password: 'Admin123!', role: 'Admin', isActive: true },
  { email: 'medic@clinixcore.test', password: 'Medic123!', role: 'Medic', isActive: true },
  { email: 'special@clinixcore.test', password: 'Special123!', role: 'Special', isActive: true },
  { email: 'reception@clinixcore.test', password: 'Reception123!', role: 'Reception', isActive: true },
  { email: 'display@clinixcore.test', password: 'Display123!', role: 'Display', isActive: true },
  { email: 'inactive@clinixcore.test', password: 'Inactive123!', role: 'Medic', isActive: false },
]

function buildInvalidCredentialsError(): AppError {
  // Exact Title text clinix-core-server's InvalidCredentialsException carries, so this mock's
  // error shape matches the real response byte for byte.
  return { code: INVALID_CREDENTIALS_CODE, message: 'Invalid email or password.', status: 401 }
}

function validateCredentialsShape(credentials: LoginCredentials): AppError | null {
  const fieldErrors: AppErrorFieldError[] = []

  if (!BASIC_EMAIL_PATTERN.test(credentials.email)) {
    fieldErrors.push({ field: 'email', message: "'Email' is not a valid email address." })
  }
  if (credentials.password.length === 0) {
    fieldErrors.push({ field: 'password', message: "'Password' must not be empty." })
  } else if (credentials.password.length > MAXIMUM_PASSWORD_LENGTH) {
    fieldErrors.push({
      field: 'password',
      message: `The length of 'Password' must be ${MAXIMUM_PASSWORD_LENGTH} characters or fewer.`,
    })
  }

  if (fieldErrors.length === 0) {
    return null
  }
  return {
    code: VALIDATION_FAILED_CODE,
    message: 'One or more fields are invalid.',
    status: 400,
    fieldErrors,
  }
}

function findMatchingAccount(credentials: LoginCredentials): MockAccountFixture | null {
  const normalizedEmail = credentials.email.trim().toLowerCase()
  const account = MOCK_ACCOUNTS.find((candidate) => candidate.email === normalizedEmail)
  if (!account || account.password !== credentials.password || !account.isActive) {
    return null
  }
  return account
}

/**
 * Mock implementation of {@link AuthService} - simulates `POST /api/v1/auth/login`'s documented
 * success/error responses against an in-memory fixture. An unknown email, a wrong password, and
 * a deactivated account are deliberately indistinguishable (same code, same message), mirroring
 * the real backend's non-enumeration guarantee.
 */
export class MockAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await sleep(MOCK_NETWORK_DELAY_MS)

    const validationError = validateCredentialsShape(credentials)
    if (validationError) {
      throw validationError
    }

    const account = findMatchingAccount(credentials)
    if (!account) {
      throw buildInvalidCredentialsError()
    }

    const response: LoginResponseDto = {
      access_token: createMockAccessToken({ email: account.email, role: account.role }),
    }
    return mapLoginResponseToSession(response)
  }
}
