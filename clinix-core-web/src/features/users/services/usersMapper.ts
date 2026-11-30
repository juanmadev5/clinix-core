import type { Role } from '../../auth/types/auth.types'
import type {
  CreateUserInput,
  CreateUserRequestDto,
  CreateUserResponseDto,
  PagedUserListResponseDto,
  PasswordResetResponseDto,
  PasswordResetResult,
  UserAccount,
  UserAccountStatus,
  UserAccountStatusResponseDto,
  UserListItemResponseDto,
  UserListPage,
  WireRole,
} from '../types/users.types'

/** The app-wide `Role` representation (`SysAdmin`/`Admin`/...) is PascalCase, matching the JWT's
 * role claim and `ProtectedRoute`'s `allowedRoles` - but every JSON request/response body this
 * feature sends/receives carries `Role` as snake_case (`sys_admin`/`admin`/...), per
 * `JsonWireFormatPolicy`'s string-enum policy. This table is the single place that translation
 * happens. */
const APP_ROLE_TO_WIRE_ROLE: Record<Role, WireRole> = {
  SysAdmin: 'sys_admin',
  Admin: 'admin',
  Medic: 'medic',
  Special: 'special',
  Reception: 'reception',
  Display: 'display',
}

const WIRE_ROLE_TO_APP_ROLE: Record<WireRole, Role> = {
  sys_admin: 'SysAdmin',
  admin: 'Admin',
  medic: 'Medic',
  special: 'Special',
  reception: 'Reception',
  display: 'Display',
}

export function mapAppRoleToWireRole(role: Role): WireRole {
  return APP_ROLE_TO_WIRE_ROLE[role]
}

function mapWireRoleToAppRole(role: WireRole | null): Role {
  if (role === null || !(role in WIRE_ROLE_TO_APP_ROLE)) {
    throw new Error(`Received an unrecognized role from the server: ${String(role)}.`)
  }
  return WIRE_ROLE_TO_APP_ROLE[role]
}

export function mapCreateUserInputToRequest(input: CreateUserInput): CreateUserRequestDto {
  return {
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
    password: input.password,
    role: mapAppRoleToWireRole(input.role),
  }
}

export function mapCreateUserResponseToAccount(response: CreateUserResponseDto): UserAccount {
  return {
    id: response.user_id,
    firstName: response.first_name,
    lastName: response.last_name,
    email: response.email,
    role: mapWireRoleToAppRole(response.role),
  }
}

export function mapUserAccountStatusResponseToStatus(response: UserAccountStatusResponseDto): UserAccountStatus {
  return {
    id: response.user_id,
    firstName: response.first_name,
    lastName: response.last_name,
    email: response.email,
    role: mapWireRoleToAppRole(response.role),
    isActive: response.is_active,
  }
}

export function mapPasswordResetResponseToResult(response: PasswordResetResponseDto): PasswordResetResult {
  return {
    id: response.user_id,
    firstName: response.first_name,
    lastName: response.last_name,
    email: response.email,
    role: mapWireRoleToAppRole(response.role),
    passwordResetAt: response.password_reset_at,
  }
}

/** clinix-core-server's OpenAPI schema generator types every paginated int32 field (`page`,
 * `page_size`, `total_count`, `total_pages`) as `number | string`, even though the real runtime
 * response always serializes a plain JSON number - normalize defensively either way rather than
 * assuming the generated type is wrong. */
function toPageInteger(value: number | string): number {
  if (typeof value === 'string') {
    return Number.parseInt(value, 10)
  }
  return value
}

function mapUserListItemResponseToAccount(response: UserListItemResponseDto): UserAccountStatus {
  return {
    id: response.user_id,
    firstName: response.first_name,
    lastName: response.last_name,
    email: response.email,
    role: mapWireRoleToAppRole(response.role),
    isActive: response.is_active,
  }
}

export function mapUserListResponseToPage(response: PagedUserListResponseDto): UserListPage {
  const totalCount = toPageInteger(response.total_count)
  const pageSize = toPageInteger(response.page_size)
  const totalPages = response.total_pages === undefined ? Math.ceil(totalCount / pageSize) : toPageInteger(response.total_pages)

  return {
    items: response.items.map(mapUserListItemResponseToAccount),
    page: toPageInteger(response.page),
    pageSize,
    totalCount,
    totalPages,
  }
}
