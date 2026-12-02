import { useTranslation } from 'react-i18next'
import { formatDateTime } from '../../../shared/utils/dates'
import type { Prescription } from '../types/clinicalRecords.types'

interface PrescriptionListTableProps {
  prescriptions: Prescription[]
  isLoading: boolean
}

/** The patient's prescription history, most recently created first - a flat-bordered table, not a
 * card kit. No row actions: this resource is append-only. */
export function PrescriptionListTable({ prescriptions, isLoading }: PrescriptionListTableProps) {
  const { t, i18n } = useTranslation()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.prescriptions.list.loading')}</p>
  }

  if (prescriptions.length === 0) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.prescriptions.list.empty')}</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-background text-text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('clinicalRecords.prescriptions.list.columns.medication')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('clinicalRecords.prescriptions.list.columns.dosage')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('clinicalRecords.prescriptions.list.columns.duration')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('clinicalRecords.prescriptions.list.columns.date')}
            </th>
          </tr>
        </thead>
        <tbody>
          {prescriptions.map((prescription) => (
            <tr key={prescription.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2 text-text">{prescription.medication}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">{prescription.dosage}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">{prescription.durationDescription}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">{formatDateTime(prescription.createdAt, i18n.language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
