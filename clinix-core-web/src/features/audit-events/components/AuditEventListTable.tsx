import { ScrollText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, joinClassNames, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../../../shared/ui/interactionStyles'
import { formatDateTime } from '../../../shared/utils/dates'
import { getRoleLabel } from '../../users/roleLabels'
import { getAuditActionLabel, getAuditTargetTypeLabel } from '../auditEventLabels'
import type { AuditEvent } from '../types/auditEvents.types'
import type { AuditActorFilter } from './AuditEventFilters'

const AUDIT_EVENT_COLUMN_COUNT = 4
/** Enough of a UUID to tell targets apart at a glance - the full value is one hover away. */
const SHORT_ID_LENGTH = 8

interface AuditEventListTableProps {
  events: AuditEvent[]
  isLoading: boolean
  onFilterByActor: (actor: AuditActorFilter) => void
}

/** The audit trail itself - one row per recorded action, most recent first. An actor's email is a
 * button that narrows the trail to that account. Unknown action codes still show, as raw code. */
export function AuditEventListTable({ events, isLoading, onFilterByActor }: AuditEventListTableProps) {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return <TableSkeleton label={t('auditEvents.list.loading')} columnCount={AUDIT_EVENT_COLUMN_COUNT} />
  }

  if (events.length === 0) {
    return <EmptyState icon={ScrollText} title={t('auditEvents.list.empty.title')} description={t('auditEvents.list.empty.description')} />
  }

  return (
    <Table isStackedOnMobile>
      <THead>
        <tr>
          <TH>{t('auditEvents.list.columns.occurredAt')}</TH>
          <TH>{t('auditEvents.list.columns.action')}</TH>
          <TH>{t('auditEvents.list.columns.actor')}</TH>
          <TH>{t('auditEvents.list.columns.target')}</TH>
        </tr>
      </THead>
      <TBody>
        {events.map((event) => {
          const actionLabel = getAuditActionLabel(t, i18n, event.action)
          const actorId = event.actorId
          const actorLabel = event.actorEmail ?? actorId
          return (
            <TR key={event.id}>
              <TD label={t('auditEvents.list.columns.occurredAt')}>
                <time dateTime={event.occurredAt} className="tabular-nums">
                  {formatDateTime(event.occurredAt, i18n.language)}
                </time>
              </TD>
              <TD label={t('auditEvents.list.columns.action')} isWrapping>
                {actionLabel && (
                  <span className="flex flex-col">
                    <span className="font-medium">{actionLabel}</span>
                    <span className="font-mono text-xs text-text-muted">{event.action}</span>
                  </span>
                )}
                {!actionLabel && <span className="font-mono text-xs">{event.action}</span>}
              </TD>
              <TD label={t('auditEvents.list.columns.actor')} isWrapping>
                {actorId && actorLabel && (
                  <span className="flex flex-col items-start">
                    <button
                      type="button"
                      onClick={() => onFilterByActor({ actorId, actorLabel })}
                      title={t('auditEvents.list.filterByActor', { actor: actorLabel })}
                      className={joinClassNames(
                        'rounded text-left font-medium text-primary underline-offset-2 hover:underline',
                        FOCUS_RING_CLASS_NAME,
                      )}
                    >
                      {actorLabel}
                    </button>
                    {event.actorRole && <span className="text-xs text-text-muted">{getRoleLabel(t, event.actorRole)}</span>}
                  </span>
                )}
                {!actorId && <span className="text-text-muted">{t('auditEvents.list.unknownActor')}</span>}
              </TD>
              <TD label={t('auditEvents.list.columns.target')}>
                {event.targetType && (
                  <span className="flex flex-col">
                    <span>{getAuditTargetTypeLabel(t, i18n, event.targetType)}</span>
                    {event.targetId && (
                      <span title={event.targetId} className="font-mono text-xs text-text-muted">
                        {event.targetId.slice(0, SHORT_ID_LENGTH)}
                      </span>
                    )}
                  </span>
                )}
                {!event.targetType && <span className="text-text-muted">{t('auditEvents.list.noTarget')}</span>}
              </TD>
            </TR>
          )
        })}
      </TBody>
    </Table>
  )
}
