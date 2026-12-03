import { useState } from 'react'
import { ShieldCheck, ShieldPlus, UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import type { AppError } from '../../../shared/errors/AppError'
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  InlineAlert,
  Panel,
  PanelBody,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  useShowToast,
} from '../../../shared/ui'
import { formatDateTime } from '../../../shared/utils/dates'
import { getRoleLabel } from '../../users/roleLabels'
import { usePatientAccessGrantActions } from '../hooks/usePatientAccessGrantActions'
import { usePatientAccessGrantList } from '../hooks/usePatientAccessGrantList'
import { PATIENT_ACCESS_GRANT_NOT_ALLOWED_CODE } from '../services/patientAccessErrorCodes'
import type { PatientAccessGrant, PatientLookupResult } from '../types/patientAccess.types'
import { GrantPatientAccessForm } from './GrantPatientAccessForm'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const GRANT_COLUMN_COUNT = 4

interface PatientAccessGrantsPanelProps {
  patient: PatientLookupResult
}

function formatGranteeName(grant: PatientAccessGrant): string {
  return `${grant.granteeFirstName} ${grant.granteeLastName}`
}

function getRevokeErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === PATIENT_ACCESS_GRANT_NOT_ALLOWED_CODE) {
    return t('patientAccess.grant.errors.notAllowed')
  }
  return t('patientAccess.revoke.errors.generic')
}

/** Who may open one patient's historia clínica: the current grants (with revoke), and the action
 * that adds one. Keyed by patient by its caller, so nothing carries over between patients. */
export function PatientAccessGrantsPanel({ patient }: PatientAccessGrantsPanelProps) {
  const { t, i18n } = useTranslation()
  const showToast = useShowToast()
  const { grants, page, totalPages, isLoading, listError, setPage, refetch } = usePatientAccessGrantList(
    patient.patientId,
  )
  const { grantAccess, isGranting, grantError, revokeAccess, isRevoking, revokeError } = usePatientAccessGrantActions(
    patient.patientId,
  )
  const [isGrantDialogOpen, setIsGrantDialogOpen] = useState(false)
  const [grantPendingRevoke, setGrantPendingRevoke] = useState<PatientAccessGrant | null>(null)

  const handleGrant = async (granteeUserId: string) => {
    const grant = await grantAccess(granteeUserId)
    if (grant) {
      setIsGrantDialogOpen(false)
      showToast(t('patientAccess.grant.success', { grantee: formatGranteeName(grant), patient: patient.fullName }))
      refetch()
    }
  }

  const handleConfirmRevoke = async () => {
    if (!grantPendingRevoke) {
      return
    }
    const didRevoke = await revokeAccess(grantPendingRevoke.granteeUserId)
    const revokedName = formatGranteeName(grantPendingRevoke)
    setGrantPendingRevoke(null)
    if (didRevoke) {
      showToast(t('patientAccess.revoke.success', { grantee: revokedName, patient: patient.fullName }))
      refetch()
    }
  }

  const grantAction = (
    <Button variant="primary" icon={ShieldPlus} onClick={() => setIsGrantDialogOpen(true)}>
      {t('patientAccess.grant.open')}
    </Button>
  )
  const revokeErrorMessage = getRevokeErrorMessage(revokeError, t)

  return (
    <Panel
      isFlush
      title={t('patientAccess.grants.title')}
      description={t('patientAccess.grants.subtitle', { patient: patient.fullName })}
      actions={grants.length > 0 ? grantAction : undefined}
    >
      {revokeErrorMessage && (
        <PanelBody>
          <InlineAlert>{revokeErrorMessage}</InlineAlert>
        </PanelBody>
      )}
      {listError && (
        <PanelBody>
          <InlineAlert>{t('patientAccess.grants.errors.generic')}</InlineAlert>
        </PanelBody>
      )}
      {!listError && isLoading && <TableSkeleton label={t('patientAccess.grants.loading')} columnCount={GRANT_COLUMN_COUNT} rowCount={2} />}
      {!listError && !isLoading && grants.length === 0 && (
        <EmptyState
          icon={ShieldCheck}
          title={t('patientAccess.grants.empty.title')}
          description={t('patientAccess.grants.empty.description')}
          action={grantAction}
        />
      )}
      {!listError && !isLoading && grants.length > 0 && (
        <>
          <Table isStackedOnMobile>
            <THead>
              <tr>
                <TH>{t('patientAccess.grants.columns.grantee')}</TH>
                <TH>{t('patientAccess.grants.columns.role')}</TH>
                <TH>{t('patientAccess.grants.columns.grantedAt')}</TH>
                <TH isLabelHidden align="end">
                  {t('patientAccess.grants.columns.actions')}
                </TH>
              </tr>
            </THead>
            <TBody>
              {grants.map((grant) => (
                <TR key={grant.granteeUserId}>
                  <TD label={t('patientAccess.grants.columns.grantee')} isFullWidthOnMobile>
                    <span className="font-medium">{formatGranteeName(grant)}</span>
                  </TD>
                  <TD label={t('patientAccess.grants.columns.role')}>{getRoleLabel(t, grant.granteeRole)}</TD>
                  <TD label={t('patientAccess.grants.columns.grantedAt')}>
                    <span className="text-text-muted">{formatDateTime(grant.grantedAt, i18n.language)}</span>
                  </TD>
                  <TD isFullWidthOnMobile align="end">
                    <Button
                      size="sm"
                      variant="dangerGhost"
                      icon={UserX}
                      onClick={() => setGrantPendingRevoke(grant)}
                      aria-label={t('patientAccess.revoke.actionFor', { grantee: formatGranteeName(grant) })}
                    >
                      {t('patientAccess.revoke.action')}
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Dialog
        isOpen={isGrantDialogOpen}
        onClose={() => setIsGrantDialogOpen(false)}
        title={t('patientAccess.grant.title')}
        description={t('patientAccess.grant.subtitle', { patient: patient.fullName })}
      >
        <GrantPatientAccessForm
          alreadyGrantedUserIds={new Set(grants.map((grant) => grant.granteeUserId))}
          onGrant={handleGrant}
          isGranting={isGranting}
          grantError={grantError}
          onCancel={() => setIsGrantDialogOpen(false)}
        />
      </Dialog>

      <ConfirmDialog
        isOpen={grantPendingRevoke !== null}
        onClose={() => setGrantPendingRevoke(null)}
        onConfirm={() => void handleConfirmRevoke()}
        title={t('patientAccess.revoke.confirm.title')}
        description={t('patientAccess.revoke.confirm.description', {
          grantee: grantPendingRevoke ? formatGranteeName(grantPendingRevoke) : '',
          patient: patient.fullName,
        })}
        confirmLabel={t('patientAccess.revoke.confirm.confirm')}
        isConfirming={isRevoking}
        confirmingLabel={t('patientAccess.revoke.confirm.confirming')}
      />
    </Panel>
  )
}
