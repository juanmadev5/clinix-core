import type { AuditEventsService } from './auditEventsService'
import { HttpAuditEventsService } from './httpAuditEventsService'

export const auditEventsService: AuditEventsService = new HttpAuditEventsService()

export type { AuditEventsService } from './auditEventsService'
