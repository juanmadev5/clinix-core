import { ArrowLeft, MonitorPlay } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import { buildCorridorBoardPath, ROUTE_PATHS } from '../../../app/routePaths'
import { getButtonClassName, InlineAlert, PageContainer, PageHeader } from '../../../shared/ui'
import { buildCorridorLocationState, getRoutedCorridor } from '../corridorLocationState'
import { isValidCorridorId } from '../corridorsValidationRules'
import { useCorridorName } from '../hooks/useCorridorName'
import { AssignedMedicsPanel } from './AssignedMedicsPanel'
import { ConsultingRoomsPanel } from './ConsultingRoomsPanel'

/**
 * One corridor's set-up: its consulting rooms and the médicos assigned to it, side by side from
 * `lg` up, plus the way into its waiting-room board. Keyed by corridor below the header, so moving
 * to another corridor never reuses a panel's state.
 */
export function CorridorDetailPage() {
  const { t } = useTranslation()
  const { corridorId } = useParams<{ corridorId: string }>()

  const backLink = (
    <Link to={ROUTE_PATHS.corridors} className={getButtonClassName({ variant: 'ghost', size: 'md' })}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t('corridors.detail.back')}
    </Link>
  )

  if (!isValidCorridorId(corridorId)) {
    return (
      <PageContainer>
        <PageHeader title={t('corridors.detail.unknownTitle')} actions={backLink} />
        <InlineAlert>{t('corridors.detail.invalidId')}</InlineAlert>
      </PageContainer>
    )
  }

  return <CorridorDetail key={corridorId} corridorId={corridorId} backLink={backLink} />
}

function CorridorDetail({ corridorId, backLink }: { corridorId: string; backLink: ReactNode }) {
  const { t } = useTranslation()
  const location = useLocation()
  const routedCorridor = getRoutedCorridor(location.state, corridorId)
  const { corridorName, isResolving } = useCorridorName(corridorId, routedCorridor)

  let title = t('corridors.detail.unknownTitle')
  if (corridorName) {
    title = corridorName
  } else if (isResolving) {
    title = t('corridors.detail.loadingTitle')
  }

  const actions = (
    <>
      {backLink}
      <Link
        to={buildCorridorBoardPath(corridorId)}
        state={corridorName ? buildCorridorLocationState({ id: corridorId, name: corridorName }) : undefined}
        className={getButtonClassName({ variant: 'primary', size: 'md' })}
      >
        <MonitorPlay aria-hidden="true" className="size-4" />
        {t('corridors.detail.openBoard')}
      </Link>
    </>
  )

  return (
    <PageContainer>
      <PageHeader
        eyebrow={t('corridors.detail.eyebrow')}
        title={title}
        description={t('corridors.detail.subtitle')}
        actions={actions}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ConsultingRoomsPanel corridorId={corridorId} />
        <AssignedMedicsPanel corridorId={corridorId} />
      </div>
    </PageContainer>
  )
}
