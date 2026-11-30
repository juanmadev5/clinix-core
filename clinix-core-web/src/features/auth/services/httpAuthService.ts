import { apiRequest } from '../../../shared/api/httpClient'
import type { AuthSession, LoginCredentials, LoginRequestDto, LoginResponseDto } from '../types/auth.types'
import { mapLoginResponseToSession } from './authMapper'
import type { AuthService } from './authService'

const LOGIN_PATH = '/api/v1/auth/login'

/**
 * Real implementation of {@link AuthService} - calls clinix-core-server's documented
 * `POST /api/v1/auth/login` through the shared API client, which already normalizes any
 * non-2xx response (invalid credentials, validation failure, rate limit) into an `AppError`.
 */
export class HttpAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const request: LoginRequestDto = { email: credentials.email, password: credentials.password }
    const response = await apiRequest<LoginResponseDto>({
      method: 'POST',
      path: LOGIN_PATH,
      body: request,
    })
    return mapLoginResponseToSession(response)
  }
}
