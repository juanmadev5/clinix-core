import type { components } from '../../../shared/api/generated-types'
import type { Role } from '../../auth/types/auth.types'

/**
 * Wire-format DTOs for `UsersController` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, so they can never drift from
 * clinix-core-server's real contract now that its schema generator shares the same
 * snake_case/string-enum policy the controllers actually serialize with.
 */
export type CreateUserRequestDto = components['schemas']['CreateUserRequest']
export type CreateUserResponseDto = components['schemas']['CreateUserResponse']
export type UserAccountActionRequestDto = components['schemas']['UserAccountActionRequest']
export type UserAccountStatusResponseDto = components['schemas']['UserAccountStatusResponse']
export type PasswordResetResponseDto = components['schemas']['PasswordResetResponse']
export type UserListItemResponseDto = components['schemas']['UserListItemResponse']
export type PagedUserListResponseDto = components['schemas']['PagedResponseOfUserListItemResponse']
export type WireRole = NonNullable<components['schemas']['Role']>

/** The data a "create account" form collects - camelCase view model, mapped to
 * `CreateUserRequestDto` at the service boundary. `role` uses the app-wide `Role` representation
 * (`SysAdmin`/`Admin`/...), the same one `AuthenticatedUser`/`ProtectedRoute` already use. */
export interface CreateUserInput {
  firstName: string
  lastName: string
  email: string
  password: string
  role: Role
}

/** An account's identifying info - the view model every users-feature response maps down to. */
export interface UserAccount {
  id: string
  firstName: string
  lastName: string
  email: string
  role: Role
}

/** An account plus its current active/inactive state - returned after create/deactivate/reactivate. */
export interface UserAccountStatus extends UserAccount {
  isActive: boolean
}

/** Confirms a password reset happened - never carries the reset password itself, since it's
 * always the same fixed, documented value the caller already knows. */
export interface PasswordResetResult extends UserAccount {
  passwordResetAt: string
}

/** Optional query filters `GET /api/v1/users` accepts - both narrow the result on top of
 * whatever visibility scope the acting role is already restricted to server-side (see
 * `userRoleHierarchy.ts`'s `getListRoleFilterOptions`). `undefined` means "no filter". */
export interface UserListFilters {
  role?: Role
  isActive?: boolean
}

/** One page of the account listing - the view model `useUserList` exposes, mapped from
 * `PagedUserListResponseDto`. `items` reuses `UserAccountStatus` since a list row carries exactly
 * the same identifying-plus-status fields as any other account-status response; `created_by` is
 * part of the wire response but never mapped through, since this screen has no id-to-name
 * resolution for it and doesn't need to show it. */
export interface UserListPage {
  items: UserAccountStatus[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}
