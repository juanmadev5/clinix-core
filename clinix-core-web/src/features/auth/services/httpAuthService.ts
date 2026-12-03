import { apiRequest } from '../../../shared/api/httpClient'
import type {
  AuthSession,
  ChangePasswordInput,
  LoginCredentials,
  LoginRequestDto,
  LoginResponseDto,
} from '../types/auth.types'
import { mapChangePasswordInputToRequest, mapLoginResponseToSession } from './authMapper'
import type { AuthService } from './authService'

const LOGIN_PATH = '/api/v1/auth/login'
const REFRESH_PATH = '/api/v1/auth/refresh'
const LOGOUT_PATH = '/api/v1/auth/logout'
const CHANGE_PASSWORD_PATH = '/api/v1/auth/change-password'

/**
 * Real implementation of {@link AuthService} - calls clinix-core-server's documented
 * `POST /api/v1/auth/login`/`refresh`/`logout` through the shared API client, which already
 * normalizes any non-2xx response (invalid credentials, validation failure, rate limit, a
 * rejected refresh token) into an `AppError`.
 *
 * All three - `login`, `refresh`, `logout` - set `skipUnauthorizedRetry` so a `401` from any of
 * them never triggers the shared client's own 401-retry dance. For `refresh`/`logout`, that dance
 * itself calls back into `refresh`, and letting a failed refresh attempt another refresh would
 * race the backend's one-shot refresh-token rotation (presenting the same refresh token twice
 * gets treated as a replay and revokes the whole session). For `login`, a `401` just means wrong
 * credentials - there's no access token to refresh, and retrying would burn the refresh
 * endpoint's shared per-IP rate limit on every bad-password attempt. `changePassword` opts out for
 * the same reason as `login`: its `401 INVALID_CREDENTIALS` means a wrong current password, and a
 * retry would only spend another attempt of the per-IP limit it shares with login.
 */
export class HttpAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const request: LoginRequestDto = { email: credentials.email, password: credentials.password }
    const response = await apiRequest<LoginResponseDto>({
      method: 'POST',
      path: LOGIN_PATH,
      body: request,
      skipUnauthorizedRetry: true,
    })
    return mapLoginResponseToSession(response)
  }

  async refresh(): Promise<AuthSession> {
    const response = await apiRequest<LoginResponseDto>({
      method: 'POST',
      path: REFRESH_PATH,
      skipUnauthorizedRetry: true,
      // A failed refresh (expired/invalid/no cookie) is business-as-usual - the mount-time
      // silent-restore attempt hits this on every unauthenticated page load - not an application
      // error worth logging loudly.
      suppressErrorLog: true,
    })
    return mapLoginResponseToSession(response)
  }

  async logout(): Promise<void> {
    await apiRequest<void>({
      method: 'POST',
      path: LOGOUT_PATH,
      skipUnauthorizedRetry: true,
      // Logging out a session that's already over (expired/already-revoked refresh token) is
      // equally benign.
      suppressErrorLog: true,
    })
  }

  async changePassword(input: ChangePasswordInput, accessToken: string): Promise<void> {
    await apiRequest<void>({
      method: 'POST',
      path: CHANGE_PASSWORD_PATH,
      body: mapChangePasswordInputToRequest(input),
      accessToken,
      skipUnauthorizedRetry: true,
    })
  }
}
