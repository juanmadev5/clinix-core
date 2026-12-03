import { ClipboardList } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import type { Specialty } from '../types/specialties.types'

const SPECIALTY_COLUMN_COUNT = 1

interface SpecialtyListTableProps {
  specialties: Specialty[]
  isLoading: boolean
  /** Shown in the empty state, for a role that may create the first specialty. */
  emptyStateAction?: ReactNode
}

/** The institution's specialty list - a single-column table, so it never needs a stacked mobile layout. */
export function SpecialtyListTable({ specialties, isLoading, emptyStateAction }: SpecialtyListTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <TableSkeleton label={t('specialties.list.loading')} columnCount={SPECIALTY_COLUMN_COUNT} />
  }

  if (specialties.length === 0) {
    return <EmptyState icon={ClipboardList} title={t('specialties.list.empty')} action={emptyStateAction} />
  }

  return (
    <Table>
      <THead>
        <tr>
          <TH>{t('specialties.list.columns.name')}</TH>
        </tr>
      </THead>
      <TBody>
        {specialties.map((specialty) => (
          <TR key={specialty.id}>
            <TD>
              <span className="font-medium">{specialty.name}</span>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}
