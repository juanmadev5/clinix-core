import { Pill } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import { formatDateTime } from '../../../shared/utils/dates'
import type { Prescription } from '../types/clinicalRecords.types'

interface PrescriptionListTableProps {
  prescriptions: Prescription[]
  isLoading: boolean
}

const PRESCRIPTION_COLUMN_COUNT = 4

/** The patient's prescription history, most recently created first - collapses into stacked cards
 * on phones. No row actions: this resource is append-only. */
export function PrescriptionListTable({ prescriptions, isLoading }: PrescriptionListTableProps) {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return (
      <TableSkeleton label={t('clinicalRecords.prescriptions.list.loading')} columnCount={PRESCRIPTION_COLUMN_COUNT} />
    )
  }

  if (prescriptions.length === 0) {
    return <EmptyState icon={Pill} title={t('clinicalRecords.prescriptions.list.empty')} />
  }

  return (
    <Table isStackedOnMobile>
      <THead>
        <tr>
          <TH>{t('clinicalRecords.prescriptions.list.columns.medication')}</TH>
          <TH>{t('clinicalRecords.prescriptions.list.columns.dosage')}</TH>
          <TH>{t('clinicalRecords.prescriptions.list.columns.duration')}</TH>
          <TH>{t('clinicalRecords.prescriptions.list.columns.date')}</TH>
        </tr>
      </THead>
      <TBody>
        {prescriptions.map((prescription) => (
          <TR key={prescription.id}>
            <TD label={t('clinicalRecords.prescriptions.list.columns.medication')} isFullWidthOnMobile isWrapping>
              <span className="font-medium">{prescription.medication}</span>
            </TD>
            <TD label={t('clinicalRecords.prescriptions.list.columns.dosage')} isWrapping>
              {prescription.dosage}
            </TD>
            <TD label={t('clinicalRecords.prescriptions.list.columns.duration')} isWrapping>
              {prescription.durationDescription}
            </TD>
            <TD label={t('clinicalRecords.prescriptions.list.columns.date')}>
              <span className="text-text-muted">{formatDateTime(prescription.createdAt, i18n.language)}</span>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  )
}
