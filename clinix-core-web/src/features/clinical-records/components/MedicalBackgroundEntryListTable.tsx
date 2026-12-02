import { useTranslation } from 'react-i18next'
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

/** The patient's allergy/history entries - a flat-bordered table, not a card kit. Unlike
 * `ConsultationNoteListTable`/`PrescriptionListTable`, this resource isn't append-only: each
 * active row offers a "deactivate" action, disabled once the row is already inactive so a stale
 * list (e.g. after a double-click) can't trigger the backend's own already-deactivated conflict
 * through normal use. */
export function MedicalBackgroundEntryListTable({
  patientId,
  entries,
  isLoading,
  onChanged,
}: MedicalBackgroundEntryListTableProps) {
  const { t } = useTranslation()
  const { deactivateEntry, deactivatingEntryId, deactivateError } = useDeactivateMedicalBackgroundEntry(
    patientId,
    onChanged,
  )

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.medicalBackground.list.loading')}</p>
  }

  if (entries.length === 0) {
    return <p className="text-sm text-text-muted">{t('clinicalRecords.medicalBackground.list.empty')}</p>
  }

  const deactivateErrorMessage = (() => {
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
  })()

  return (
    <div className="flex flex-col gap-3">
      {deactivateErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {deactivateErrorMessage}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-background text-text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.medicalBackground.list.columns.type')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.medicalBackground.list.columns.description')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.medicalBackground.list.columns.status')}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {t('clinicalRecords.medicalBackground.list.columns.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-border">
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {t(`clinicalRecords.medicalBackground.types.${entry.type}`)}
                </td>
                <td className="px-3 py-2 text-text">{entry.description}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {entry.isActive
                    ? t('clinicalRecords.medicalBackground.list.statusActive')
                    : t('clinicalRecords.medicalBackground.list.statusInactive')}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-text">
                  {entry.isActive && (
                    <button
                      type="button"
                      disabled={deactivatingEntryId !== null}
                      onClick={() => deactivateEntry(entry.id)}
                      className="rounded-md border border-border px-2 py-1 text-xs font-medium text-danger transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deactivatingEntryId === entry.id
                        ? t('clinicalRecords.medicalBackground.list.deactivating')
                        : t('clinicalRecords.medicalBackground.list.deactivate')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
