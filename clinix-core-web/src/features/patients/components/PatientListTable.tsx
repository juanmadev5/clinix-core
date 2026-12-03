import { FileText, SearchX, UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buildPatientClinicalRecordPath } from '../../../app/routePaths'
import { EmptyState, getButtonClassName, Table, TableSkeleton, TBody, TD, TH, THead, TR } from '../../../shared/ui'
import { formatDate } from '../../../shared/utils/dates'
import { useAuth } from '../../auth/hooks/useAuth'
import { CLINICAL_RECORD_ACCESS_ROLES } from '../../clinical-records/clinicalRecordAccessRules'
import type { Patient } from '../types/patients.types'

interface PatientListTableProps {
  patients: Patient[]
  isLoading: boolean
  /** Shown in the empty state - the "register the first patient" action. */
  emptyStateAction?: ReactNode
  /** The search the list is currently narrowed by - an empty result then means "no match", not
   * "no patients yet". */
  appliedSearch?: string
}

const PATIENT_COLUMN_COUNT = 4

/** The registered-patients list - collapses into stacked cards on phones. The "view historia
 * clínica" link reuses `clinical-records`' own `CLINICAL_RECORD_ACCESS_ROLES` rather than a
 * duplicate local constant - same cross-feature-import precedent as
 * `appointments/hooks/usePatientOptions.ts` importing this feature's own service/types directly.
 * The route guard on `ClinicalRecordPage` itself stays the real enforcement point either way; this
 * only decides whether to render the link at all - `admin`/`sys_admin`/`reception`/`display` never
 * see clinical data, so a `reception` session must never even see the link. */
export function PatientListTable({ patients, isLoading, emptyStateAction, appliedSearch }: PatientListTableProps) {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const canViewClinicalRecord = user !== null && CLINICAL_RECORD_ACCESS_ROLES.includes(user.role)

  if (isLoading) {
    return <TableSkeleton label={t('patients.list.loading')} columnCount={PATIENT_COLUMN_COUNT} />
  }

  if (patients.length === 0 && appliedSearch) {
    return (
      <EmptyState
        icon={SearchX}
        title={t('patients.list.noMatches.title', { search: appliedSearch })}
        description={t('patients.list.noMatches.description')}
      />
    )
  }

  if (patients.length === 0) {
    return <EmptyState icon={UsersRound} title={t('patients.list.empty')} action={emptyStateAction} />
  }

  return (
    <Table isStackedOnMobile>
      <THead>
        <tr>
          <TH>{t('patients.list.columns.fullName')}</TH>
          <TH>{t('patients.list.columns.documentId')}</TH>
          <TH>{t('patients.list.columns.dateOfBirth')}</TH>
          <TH>{t('patients.list.columns.phone')}</TH>
          {canViewClinicalRecord && (
            <TH isLabelHidden align="end">
              {t('patients.list.columns.actions')}
            </TH>
          )}
        </tr>
      </THead>
      <TBody>
        {patients.map((patient) => (
          <TR key={patient.id}>
            <TD label={t('patients.list.columns.fullName')} isFullWidthOnMobile>
              <span className="font-medium">{patient.fullName}</span>
            </TD>
            <TD label={t('patients.list.columns.documentId')}>{patient.documentId}</TD>
            <TD label={t('patients.list.columns.dateOfBirth')}>{formatDate(patient.dateOfBirth, i18n.language)}</TD>
            <TD label={t('patients.list.columns.phone')}>
              <span className="text-text-muted">{patient.phone ?? t('patients.list.noPhone')}</span>
            </TD>
            {canViewClinicalRecord && (
              <TD isFullWidthOnMobile align="end">
                <Link
                  to={buildPatientClinicalRecordPath(patient.id)}
                  state={{ patient }}
                  className={getButtonClassName({ variant: 'secondary', size: 'sm' })}
                >
                  <FileText aria-hidden="true" className="size-4" />
                  {t('clinicalRecords.viewLink')}
                </Link>
              </TD>
            )}
          </TR>
        ))}
      </TBody>
    </Table>
  )
}
