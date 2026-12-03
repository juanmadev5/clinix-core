import { useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { Button, Dialog, InlineAlert, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { getPatientRecordSectionState } from './clinicalRecordErrorMessages'

interface CreateFormHandlers {
  onCreated: () => void
  onCancel: () => void
}

interface PatientRecordSectionProps {
  listTitle: string
  /** Extra controls next to the create action (e.g. a filter toggle). */
  listHeaderControls?: ReactNode
  createActionLabel: string
  createActionIcon: LucideIcon
  createDialogTitle: string
  createSuccessMessage: string
  /** Renders the create/upload form inside the dialog, wired to close it on success or cancel. */
  renderCreateForm: (handlers: CreateFormHandlers) => ReactNode
  /** Runs after a successful create, once the dialog has closed (e.g. to refetch from page 1). */
  onCreated: () => void
  listError: AppError | null
  /** The section-specific message for a list failure that isn't access-denied/patient-not-found. */
  genericListErrorMessage: string
  /** The table plus its pagination - replaced by the list error message when the list failed. */
  list: ReactNode
}

/** The list-first layout every historia clínica tab shares - a panel with the record list and a
 * create action opening its form in a dialog - applying `getPatientRecordSectionState`'s gating
 * rule in one place. */
export function PatientRecordSection({
  listTitle,
  listHeaderControls,
  createActionLabel,
  createActionIcon,
  createDialogTitle,
  createSuccessMessage,
  renderCreateForm,
  onCreated,
  listError,
  genericListErrorMessage,
  list,
}: PatientRecordSectionProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { canCreate, listErrorMessage } = getPatientRecordSectionState(listError, genericListErrorMessage, t)

  const closeCreateDialog = () => setIsCreateDialogOpen(false)

  const handleCreated = () => {
    closeCreateDialog()
    showToast(createSuccessMessage)
    onCreated()
  }

  return (
    <Panel
      isFlush
      title={listTitle}
      actions={
        <>
          {listHeaderControls}
          {canCreate && (
            <Button variant="primary" size="sm" icon={createActionIcon} onClick={() => setIsCreateDialogOpen(true)}>
              {createActionLabel}
            </Button>
          )}
        </>
      }
    >
      {listErrorMessage && (
        <PanelBody>
          <InlineAlert>{listErrorMessage}</InlineAlert>
        </PanelBody>
      )}
      {!listErrorMessage && list}

      <Dialog isOpen={isCreateDialogOpen} onClose={closeCreateDialog} title={createDialogTitle} size="lg">
        {renderCreateForm({ onCreated: handleCreated, onCancel: closeCreateDialog })}
      </Dialog>
    </Panel>
  )
}
