import type { AuthService } from './authService'
import { HttpAuthService } from './httpAuthService'

export const authService: AuthService = new HttpAuthService()

export type { AuthService } from './authService'
