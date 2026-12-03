import type { AuditEventListFilter, AuditEventListPage } from '../types/auditEvents.types'

/**
 * One method per `clinix-core-server` `AuditEventsController` endpoint this feature needs.
 * `HttpAuditEventsService` is the real `fetch`-based implementation; any alternative satisfies
 * this exact same interface, so swapping one for the other is a one-line change in
 * `services/index.ts`.
 */
export interface AuditEventsService {
  /** The audit trail, paginated, most recent first. */
  listAuditEvents(
    filter: AuditEventListFilter,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AuditEventListPage>
}
