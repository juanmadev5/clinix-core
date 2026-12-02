import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { getPatientRecordSectionState } from './clinicalRecordErrorMessages'

interface PatientRecordSectionProps {
  createTitle: string
  createForm: ReactNode
  listTitle: string
  /** Extra controls rendered next to the list title (e.g. a filter toggle). */
  listHeaderControls?: ReactNode
  listError: AppError | null
  /** The section-specific message for a list failure that isn't access-denied/patient-not-found. */
  genericListErrorMessage: string
  /** The table plus its pagination - replaced by the list error message when the list failed. */
  list: ReactNode
}

/** The create-form-above-list layout every historia clínica tab shares, applying
 * `getPatientRecordSectionState`'s gating rule in one place. */
export function PatientRecordSection({
  createTitle,
  createForm,
  listTitle,
  listHeaderControls,
  listError,
  genericListErrorMessage,
  list,
}: PatientRecordSectionProps) {
  const { t } = useTranslation()
  const { canCreate, listErrorMessage } = getPatientRecordSectionState(listError, genericListErrorMessage, t)

  return (
    <div className="flex flex-col gap-8">
      {canCreate && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-text">{createTitle}</h2>
          {createForm}
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{listTitle}</h2>
          {listHeaderControls}
        </div>
        {listErrorMessage && (
          <p className="text-sm text-danger" role="alert">
            {listErrorMessage}
          </p>
        )}
        {!listErrorMessage && list}
      </section>
    </div>
  )
}
