/**
 * Wire-format DTOs for `POST /api/v1/auth/login` - the exact request/response shape
 * clinix-core-server's AuthController returns, snake_case field names included.
 *
 * Hand-written rather than imported from `shared/api/generated-types.ts`: clinix-core-server's
 * MVC controllers serialize with `JsonNamingPolicy.SnakeCaseLower` (configured via
 * `AddJsonOptions` in Program.cs), but `Microsoft.AspNetCore.OpenApi`'s schema generator reads a
 * separate `JsonSerializerOptions` instance that was never given that same policy, so the
 * generated `LoginResponse` schema comes out as `{ accessToken: string }` - camelCase,
 * contradicting the real runtime wire format, which is `{"access_token": "..."}`. Confirmed
 * directly against the backend's own startup configuration. This is a backend-side OpenAPI
 * generation gap, not a frontend choice.
 */
export interface LoginRequestDto {
  email: string
  password: string
}

export interface LoginResponseDto {
  access_token: string
}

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
}
