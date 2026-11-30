import { useTranslation } from 'react-i18next'
import type { Patient } from '../types/patients.types'

interface PatientListTableProps {
  patients: Patient[]
  isLoading: boolean
}

/** The registered-patients list - a flat-bordered table, per the "no SaaS card kit, flat borders
 * for tables" visual-design convention. Wrapped in `overflow-x-auto` so it stays usable at narrow
 * viewports, per the responsive-design convention. */
export function PatientListTable({ patients, isLoading }: PatientListTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('patients.list.loading')}</p>
  }

  if (patients.length === 0) {
    return <p className="text-sm text-text-muted">{t('patients.list.empty')}</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-background text-text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('patients.list.columns.fullName')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('patients.list.columns.documentId')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('patients.list.columns.dateOfBirth')}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('patients.list.columns.phone')}
            </th>
          </tr>
        </thead>
        <tbody>
          {patients.map((patient) => (
            <tr key={patient.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2 text-text">{patient.fullName}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">{patient.documentId}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">{patient.dateOfBirth}</td>
              <td className="whitespace-nowrap px-3 py-2 text-text">
                {patient.phone ?? t('patients.list.noPhone')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
