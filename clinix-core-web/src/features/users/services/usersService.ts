import type {
  CreateUserInput,
  PasswordResetResult,
  UserAccount,
  UserAccountStatus,
  UserListFilters,
  UserListPage,
} from '../types/users.types'

/**
 * One method per `clinix-core-server` `UsersController` endpoint this feature needs.
 * `HttpUsersService` is the real `fetch`-based implementation; any future alternative
 * implementation satisfies this exact same interface, so swapping one for the other is a
 * one-line change in `services/index.ts` - no hook or component changes.
 *
 * Every method takes the acting user's `accessToken` explicitly rather than reaching into the
 * auth store itself, so this feature's services stay free of any dependency on `features/auth`
 * beyond the shared `Role` type - the calling hook is the one place that already holds a session.
 * `currentPassword` is only ever read by the backend for an admin-on-admin action (see
 * `userRoleHierarchy.ts`'s `requiresStepUpReauthentication`); every other call simply omits it.
 */
export interface UsersService {
  createUser(input: CreateUserInput, accessToken: string): Promise<UserAccount>
  /** Lists accounts, paginated and already scoped server-side to whatever the acting role is
   * allowed to see (see `userRoleHierarchy.ts`'s `getListRoleFilterOptions`) - `filters` only
   * ever narrows further within that scope, it never widens it. */
  listUsers(filters: UserListFilters, page: number, pageSize: number, accessToken: string): Promise<UserListPage>
  deactivateUser(targetUserId: string, accessToken: string, currentPassword?: string): Promise<UserAccountStatus>
  reactivateUser(targetUserId: string, accessToken: string, currentPassword?: string): Promise<UserAccountStatus>
  resetPassword(targetUserId: string, accessToken: string, currentPassword?: string): Promise<PasswordResetResult>
}
