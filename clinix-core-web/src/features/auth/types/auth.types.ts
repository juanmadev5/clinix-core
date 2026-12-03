import type { components } from '../../../shared/api/generated-types'

/**
 * Wire-format DTOs for `AuthController` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, now that clinix-core-server's schema
 * generator shares the same snake_case policy the controllers actually serialize with.
 * `LoginResponseDto` is shared by `POST /auth/login` and `POST /auth/refresh`.
 */
export type LoginRequestDto = components['schemas']['LoginRequest']
export type LoginResponseDto = components['schemas']['LoginResponse']
export type ChangePasswordRequestDto = components['schemas']['ChangePasswordRequest']

/** The institution role names, exactly as clinix-core-server's `Role` enum serializes them in
 * the JWT's role claim (PascalCase - never the snake_case JSON bodies use). */
export type Role = 'SysAdmin' | 'Admin' | 'Medic' | 'Special' | 'Reception' | 'Display'

/** View model the rest of the auth feature actually renders - camelCase, UI-shaped. `id` is the
 * acting user's own account id (from the JWT's NameIdentifier claim), needed so a médico
 * self-configuring their own schedule/specialty enablement (see `features/medic-configuration`)
 * knows their own id without a separate lookup. */
export interface AuthenticatedUser {
  id: string
  email: string
  role: Role
}

/** The credentials a login form collects - camelCase view model, mapped to LoginRequestDto at
 * the service boundary. */
export interface LoginCredentials {
  email: string
  password: string
}

/** The authenticated session a successful login produces - the view model `useAuth`/the auth
 * store actually hold. `accessToken` is kept alongside the decoded `user` since it's still
 * needed verbatim (e.g. as a future `Authorization` header), even though components never see
 * the raw `LoginResponseDto` it was mapped from. */
export interface AuthSession {
  user: AuthenticatedUser
  accessToken: string
  /** The account still has to replace a reset/temporary password before it may do anything else -
   * every other authenticated call answers `403 PASSWORD_CHANGE_REQUIRED` until it does. Read
   * fresh from the login/refresh response body, never from a JWT claim. */
  mustChangePassword: boolean
}

/** The data the change-password form collects - mapped to `ChangePasswordRequestDto` at the
 * service boundary. The form's own "confirm new password" field never leaves the form. */
export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}
