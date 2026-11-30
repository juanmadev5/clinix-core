import { apiRequest } from '../../../shared/api/httpClient'
import type {
  CreateUserResponseDto,
  PagedUserListResponseDto,
  PasswordResetResponseDto,
  UserAccountActionRequestDto,
  UserAccountStatusResponseDto,
} from '../types/users.types'
import type {
  CreateUserInput,
  PasswordResetResult,
  UserAccount,
  UserAccountStatus,
  UserListFilters,
  UserListPage,
} from '../types/users.types'
import {
  mapAppRoleToWireRole,
  mapCreateUserInputToRequest,
  mapCreateUserResponseToAccount,
  mapPasswordResetResponseToResult,
  mapUserAccountStatusResponseToStatus,
  mapUserListResponseToPage,
} from './usersMapper'
import type { UsersService } from './usersService'

const USERS_PATH = '/api/v1/users'

function buildActionRequestBody(currentPassword: string | undefined): UserAccountActionRequestDto {
  return { current_password: currentPassword ?? null }
}

function buildListUsersQueryString(filters: UserListFilters, page: number, pageSize: number): string {
  const queryParams = new URLSearchParams()
  if (filters.role) {
    queryParams.set('role', mapAppRoleToWireRole(filters.role))
  }
  if (filters.isActive !== undefined) {
    queryParams.set('is_active', String(filters.isActive))
  }
  queryParams.set('page', String(page))
  queryParams.set('page_size', String(pageSize))
  return queryParams.toString()
}

/**
 * Real implementation of {@link UsersService} - calls clinix-core-server's documented
 * `UsersController` endpoints through the shared API client, which already normalizes any
 * non-2xx response (permission denial, validation failure, conflict, rate limit) into an
 * `AppError`.
 */
export class HttpUsersService implements UsersService {
  async createUser(input: CreateUserInput, accessToken: string): Promise<UserAccount> {
    const response = await apiRequest<CreateUserResponseDto>({
      method: 'POST',
      path: USERS_PATH,
      body: mapCreateUserInputToRequest(input),
      accessToken,
    })
    return mapCreateUserResponseToAccount(response)
  }

  async listUsers(
    filters: UserListFilters,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<UserListPage> {
    const queryString = buildListUsersQueryString(filters, page, pageSize)
    const response = await apiRequest<PagedUserListResponseDto>({
      method: 'GET',
      path: `${USERS_PATH}?${queryString}`,
      accessToken,
    })
    return mapUserListResponseToPage(response)
  }

  async deactivateUser(
    targetUserId: string,
    accessToken: string,
    currentPassword?: string,
  ): Promise<UserAccountStatus> {
    const response = await apiRequest<UserAccountStatusResponseDto>({
      method: 'PUT',
      path: `${USERS_PATH}/${targetUserId}/deactivate`,
      body: buildActionRequestBody(currentPassword),
      accessToken,
    })
    return mapUserAccountStatusResponseToStatus(response)
  }

  async reactivateUser(
    targetUserId: string,
    accessToken: string,
    currentPassword?: string,
  ): Promise<UserAccountStatus> {
    const response = await apiRequest<UserAccountStatusResponseDto>({
      method: 'PUT',
      path: `${USERS_PATH}/${targetUserId}/reactivate`,
      body: buildActionRequestBody(currentPassword),
      accessToken,
    })
    return mapUserAccountStatusResponseToStatus(response)
  }

  async resetPassword(
    targetUserId: string,
    accessToken: string,
    currentPassword?: string,
  ): Promise<PasswordResetResult> {
    const response = await apiRequest<PasswordResetResponseDto>({
      method: 'PUT',
      path: `${USERS_PATH}/${targetUserId}/reset-password`,
      body: buildActionRequestBody(currentPassword),
      accessToken,
    })
    return mapPasswordResetResponseToResult(response)
  }
}
