import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'
import type { Role } from '../../auth/types/auth.types'

/**
 * Wire-format DTOs for `AuditEventsController` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written.
 */
export type AuditEventResponseDto = components['schemas']['AuditEventResponse']
export type PagedAuditEventResponseDto = components['schemas']['PagedResponseOfAuditEventResponse']

/** One recorded business action - who did what, to what, when. Every actor/target field can be
 * `null` (e.g. a failed login for an unknown email has no actor account). */
export interface AuditEvent {
  id: string
  /** Dotted action code, e.g. `user.created`. */
  action: string
  actorId: string | null
  actorEmail: string | null
  actorRole: Role | null
  targetId: string | null
  targetType: string | null
  /** ISO 8601 timestamp. */
  occurredAt: string
}

/** The audit trail's optional filters. `actionPrefix` matches by prefix server-side; `from`/`to`
 * are ISO 8601 instants. */
export interface AuditEventListFilter {
  actionPrefix?: string
  actorId?: string
  from?: string
  to?: string
}

export type AuditEventListPage = PagedResult<AuditEvent>
