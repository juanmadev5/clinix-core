import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import { mapWireRoleToAppRole } from '../../users/services/usersMapper'
import type {
  AuditEvent,
  AuditEventListFilter,
  AuditEventListPage,
  AuditEventResponseDto,
  PagedAuditEventResponseDto,
} from '../types/auditEvents.types'

export function mapAuditEventResponseToAuditEvent(response: AuditEventResponseDto): AuditEvent {
  return {
    id: response.id,
    action: response.action,
    actorId: response.actor_id,
    actorEmail: response.actor_email,
    actorRole: response.actor_role === null ? null : mapWireRoleToAppRole(response.actor_role),
    targetId: response.target_id,
    targetType: response.target_type,
    occurredAt: response.occurred_at,
  }
}

export function mapAuditEventListResponseToPage(response: PagedAuditEventResponseDto): AuditEventListPage {
  return mapPagedResponse(response, mapAuditEventResponseToAuditEvent)
}

/** Builds the audit-trail query string, omitting every filter the caller didn't set. */
export function buildAuditEventListQueryParams(
  filter: AuditEventListFilter,
  page: number,
  pageSize: number,
): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
  if (filter.actionPrefix) {
    params.set('action', filter.actionPrefix)
  }
  if (filter.actorId) {
    params.set('actor_id', filter.actorId)
  }
  if (filter.from) {
    params.set('from', filter.from)
  }
  if (filter.to) {
    params.set('to', filter.to)
  }
  return params
}
