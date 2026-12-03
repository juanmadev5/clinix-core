import { ChevronRight, MonitorPlay, Signpost } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buildCorridorBoardPath, buildCorridorDetailPath } from '../../../app/routePaths'
import { EmptyState, getButtonClassName, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import { buildCorridorLocationState } from '../corridorLocationState'
import type { Corridor } from '../types/corridors.types'

interface CorridorListTableProps {
  corridors: Corridor[]
  isLoading: boolean
  emptyStateAction?: ReactNode
}

const CORRIDOR_COLUMN_COUNT = 2

/** The corridors list - each row opens the corridor's set-up screen or its waiting-room board,
 * carrying the corridor in router state so neither has to look its name up again. */
export function CorridorListTable({ corridors, isLoading, emptyStateAction }: CorridorListTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <TableSkeleton label={t('corridors.list.loading')} columnCount={CORRIDOR_COLUMN_COUNT} />
  }

  if (corridors.length === 0) {
    return (
      <EmptyState
        icon={Signpost}
        title={t('corridors.list.empty')}
        description={t('corridors.list.emptyDescription')}
        action={emptyStateAction}
      />
    )
  }

  return (
    <Table isStackedOnMobile>
      <THead>
        <tr>
          <TH>{t('corridors.list.columns.name')}</TH>
          <TH isLabelHidden align="end">
            {t('corridors.list.columns.actions')}
          </TH>
        </tr>
      </THead>
      <TBody>
        {corridors.map((corridor) => {
          const corridorState = buildCorridorLocationState(corridor)
          return (
            <TR key={corridor.id}>
              <TD label={t('corridors.list.columns.name')} isFullWidthOnMobile>
                <span className="font-medium">{corridor.name}</span>
              </TD>
              <TD isFullWidthOnMobile align="end">
                <div className="flex flex-wrap justify-end gap-2">
                  <Link
                    to={buildCorridorBoardPath(corridor.id)}
                    state={corridorState}
                    className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
                  >
                    <MonitorPlay aria-hidden="true" className="size-4" />
                    {t('corridors.list.openBoard')}
                  </Link>
                  <Link
                    to={buildCorridorDetailPath(corridor.id)}
                    state={corridorState}
                    className={getButtonClassName({ variant: 'secondary', size: 'sm' })}
                    aria-label={t('corridors.list.manageAriaLabel', { name: corridor.name })}
                  >
                    {t('corridors.list.manage')}
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </TD>
            </TR>
          )
        })}
      </TBody>
    </Table>
  )
}
