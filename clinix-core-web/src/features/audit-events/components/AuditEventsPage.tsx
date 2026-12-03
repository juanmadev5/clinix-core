import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { InlineAlert, PageContainer, PageHeader, Panel, PanelBody } from '../../../shared/ui'
import { localDateTimeToIsoInstant } from '../../../shared/utils/dates'
import { toActionPrefix } from '../auditActionCategories'
import type { AuditActionCategory } from '../auditActionCategories'
import { useAuditEventList } from '../hooks/useAuditEventList'
import type { AuditEventListFilter } from '../types/auditEvents.types'
import { AuditEventFilters } from './AuditEventFilters'
import type { AuditActorFilter } from './AuditEventFilters'
import { AuditEventListTable } from './AuditEventListTable'
import { ObservabilityLinksPanel } from './ObservabilityLinksPanel'

/**
 * The audit trail screen (`sys_admin` and `admin`): who did what and when, filterable by action
 * family, time range and actor. System load/performance and technical logs aren't here - they're
 * in Grafana, linked from this screen when a Grafana URL is configured.
 */
export function AuditEventsPage() {
  const { t } = useTranslation()
  const [category, setCategory] = useState<AuditActionCategory | undefined>(undefined)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [actor, setActor] = useState<AuditActorFilter | null>(null)

  const filter: AuditEventListFilter = useMemo(
    () => ({
      actionPrefix: category ? toActionPrefix(category) : undefined,
      actorId: actor?.actorId,
      from: from ? localDateTimeToIsoInstant(from) : undefined,
      to: to ? localDateTimeToIsoInstant(to) : undefined,
    }),
    [category, actor, from, to],
  )

  const { events, page, totalPages, totalCount, isLoading, listError, setPage } = useAuditEventList(filter)

  return (
    <PageContainer>
      <PageHeader title={t('auditEvents.title')} description={t('auditEvents.subtitle')} />

      <ObservabilityLinksPanel />

      <Panel
        isFlush
        title={t('auditEvents.list.title')}
        description={isLoading || listError ? undefined : t('auditEvents.list.count', { count: totalCount })}
        toolbar={
          <AuditEventFilters
            category={category}
            from={from}
            to={to}
            actor={actor}
            onCategoryChange={setCategory}
            onFromChange={setFrom}
            onToChange={setTo}
            onClearActor={() => setActor(null)}
          />
        }
      >
        {listError && (
          <PanelBody>
            <InlineAlert>{t('auditEvents.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <AuditEventListTable events={events} isLoading={isLoading} onFilterByActor={setActor} />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>
    </PageContainer>
  )
}
