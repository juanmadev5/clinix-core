import { useState } from 'react'
import { Archive, HeartPulse } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InlineAlert,
  PanelBody,
  StatusDot,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  useShowToast,
} from '../../../shared/ui'
import { useDeactivateMedicalBackgroundEntry } from '../hooks/useDeactivateMedicalBackgroundEntry'
import {
  MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE,
  MEDICAL_BACKGROUND_ENTRY_NOT_FOUND_CODE,
} from '../services/clinicalRecordErrorCodes'
import type { MedicalBackgroundEntry } from '../types/clinicalRecords.types'

interface MedicalBackgroundEntryListTableProps {
  patientId: string
  entries: MedicalBackgroundEntry[]
  isLoading: boolean
  /** Called after a deactivation succeeds, or turns out to have already happened elsewhere, so
   * the section can refetch the list. */
  onChanged: () => void
}

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const MEDICAL_BACKGROUND_COLUMN_COUNT = 4

function getDeactivateErrorMessage(deactivateError: AppError | null, t: TranslateFunction): string | null {
  if (!deactivateError) {
    return null
  }
  if (deactivateError.code === MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE) {
    return t('clinicalRecords.medicalBackground.list.errors.alreadyDeactivated')
  }
  if (deactivateError.code === MEDICAL_BACKGROUND_ENTRY_NOT_FOUND_CODE) {
    return t('clinicalRecords.medicalBackground.list.errors.entryNotFound')
  }
  return t('clinicalRecords.medicalBackground.list.errors.deactivateFailed')
}

function getStatusLabel(entry: MedicalBackgroundEntry, t: TranslateFunction): string {
  if (entry.isActive) {
    return t('clinicalRecords.medicalBackground.list.statusActive')
  }
  return t('clinicalRecords.medicalBackground.list.statusInactive')
}

/** The patient's allergy/history entries - collapses into stacked cards on phones. Unlike
 * `ConsultationNoteListTable`/`PrescriptionListTable`, this resource isn't append-only: each
 * active row offers a "deactivate" action, confirmed first and disabled while any deactivation is
 * in flight, so a stale list (e.g. after a double-click) can't trigger the backend's own
 * already-deactivated conflict through normal use. */
export function MedicalBackgroundEntryListTable({
  patientId,
  entries,
  isLoading,
  onChanged,
}: MedicalBackgroundEntryListTableProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { deactivateEntry, deactivatingEntryId, deactivateError } = useDeactivateMedicalBackgroundEntry(
    patientId,
    onChanged,
  )
  const [entryPendingDeactivation, setEntryPendingDeactivation] = useState<MedicalBackgroundEntry | null>(null)

  const handleConfirmDeactivate = async () => {
    if (!entryPendingDeactivation) {
      return
    }
    const deactivatedEntry = await deactivateEntry(entryPendingDeactivation.id)
    setEntryPendingDeactivation(null)
    if (deactivatedEntry) {
      showToast(t('clinicalRecords.medicalBackground.list.deactivateSuccess'))
    }
  }

  if (isLoading) {
    return (
      <TableSkeleton
        label={t('clinicalRecords.medicalBackground.list.loading')}
        columnCount={MEDICAL_BACKGROUND_COLUMN_COUNT}
      />
    )
  }

  if (entries.length === 0) {
    return <EmptyState icon={HeartPulse} title={t('clinicalRecords.medicalBackground.list.empty')} />
  }

  const deactivateErrorMessage = getDeactivateErrorMessage(deactivateError, t)

  return (
    <>
      {deactivateErrorMessage && (
        <PanelBody>
          <InlineAlert>{deactivateErrorMessage}</InlineAlert>
        </PanelBody>
      )}
      <Table isStackedOnMobile>
        <THead>
          <tr>
            <TH>{t('clinicalRecords.medicalBackground.list.columns.type')}</TH>
            <TH>{t('clinicalRecords.medicalBackground.list.columns.description')}</TH>
            <TH>{t('clinicalRecords.medicalBackground.list.columns.status')}</TH>
            <TH isLabelHidden align="end">
              {t('clinicalRecords.medicalBackground.list.columns.actions')}
            </TH>
          </tr>
        </THead>
        <TBody>
          {entries.map((entry) => (
            <TR key={entry.id}>
              <TD label={t('clinicalRecords.medicalBackground.list.columns.type')}>
                <span className="font-medium">{t(`clinicalRecords.medicalBackground.types.${entry.type}`)}</span>
              </TD>
              <TD label={t('clinicalRecords.medicalBackground.list.columns.description')} isFullWidthOnMobile isWrapping>
                {entry.description}
              </TD>
              <TD label={t('clinicalRecords.medicalBackground.list.columns.status')}>
                <StatusDot tone={entry.isActive ? 'success' : 'neutral'} label={getStatusLabel(entry, t)} />
              </TD>
              <TD isFullWidthOnMobile align="end">
                {entry.isActive && (
                  <Button
                    size="sm"
                    variant="dangerGhost"
                    icon={Archive}
                    disabled={deactivatingEntryId !== null}
                    onClick={() => setEntryPendingDeactivation(entry)}
                  >
                    {t('clinicalRecords.medicalBackground.list.deactivate')}
                  </Button>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>

      <ConfirmDialog
        isOpen={entryPendingDeactivation !== null}
        onClose={() => setEntryPendingDeactivation(null)}
        onConfirm={handleConfirmDeactivate}
        title={t('clinicalRecords.medicalBackground.list.deactivateConfirm.title')}
        description={t('clinicalRecords.medicalBackground.list.deactivateConfirm.description')}
        confirmLabel={t('clinicalRecords.medicalBackground.list.deactivateConfirm.confirm')}
        isConfirming={deactivatingEntryId !== null}
        confirmingLabel={t('clinicalRecords.medicalBackground.list.deactivating')}
      >
        {entryPendingDeactivation && (
          <p className="text-sm font-medium text-text">{entryPendingDeactivation.description}</p>
        )}
      </ConfirmDialog>
    </>
  )
}
