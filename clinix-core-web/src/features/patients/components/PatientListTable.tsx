import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buildPatientClinicalRecordPath } from '../../../app/routePaths'
import { useAuth } from '../../auth/hooks/useAuth'
import { CLINICAL_RECORD_ACCESS_ROLES } from '../../clinical-records/clinicalRecordAccessRules'
import type { Patient } from '../types/patients.types'

interface PatientListTableProps {
  patients: Patient[]
  isLoading: boolean
}

/** The registered-patients list - a flat-bordered table, not a card kit. Wrapped in
 * `overflow-x-auto` so the table scrolls horizontally on narrow viewports instead of needing a
 * separate mobile layout. The "view historia clínica" link reuses `clinical-records`' own
 * `CLINICAL_RECORD_ACCESS_ROLES` rather than a duplicate local constant - same cross-feature-import
 * precedent as `appointments/hooks/usePatientOptions.ts` importing this feature's own
 * service/types directly. The route guard on `ClinicalRecordPage` itself stays the real
 * enforcement point either way; this only decides whether to render the link at all -
 * `admin`/`sys_admin`/`reception`/`display` never see clinical data, so a `reception` session must
 * never even see the link. */
export function PatientListTable({ patients, isLoading }: PatientListTableProps) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const canViewClinicalRecord = user !== null && CLINICAL_RECORD_ACCESS_ROLES.includes(user.role)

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
            {canViewClinicalRecord && <th scope="col" className="px-3 py-2 font-medium" />}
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
              {canViewClinicalRecord && (
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  <Link
                    to={buildPatientClinicalRecordPath(patient.id)}
                    state={{ patient }}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {t('clinicalRecords.viewLink')}
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
