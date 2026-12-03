import { apiRequest } from '../../../shared/api/httpClient'
import type { AuditEventListFilter, AuditEventListPage, PagedAuditEventResponseDto } from '../types/auditEvents.types'
import { buildAuditEventListQueryParams, mapAuditEventListResponseToPage } from './auditEventsMapper'
import type { AuditEventsService } from './auditEventsService'

const AUDIT_EVENTS_PATH = '/api/v1/audit-events'

/**
 * Real implementation of {@link AuditEventsService} - calls clinix-core-server's documented
 * `GET /api/v1/audit-events` through the shared API client, which already normalizes any non-2xx
 * response into an `AppError`.
 */
export class HttpAuditEventsService implements AuditEventsService {
  async listAuditEvents(
    filter: AuditEventListFilter,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<AuditEventListPage> {
    const queryString = buildAuditEventListQueryParams(filter, page, pageSize).toString()
    const response = await apiRequest<PagedAuditEventResponseDto>({
      method: 'GET',
      path: `${AUDIT_EVENTS_PATH}?${queryString}`,
      accessToken,
    })
    return mapAuditEventListResponseToPage(response)
  }
}
