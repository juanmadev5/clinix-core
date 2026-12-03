import { useMemo, useState } from 'react'
import { UserPlus, UsersRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Button, Dialog, EmptyState, InlineAlert, ListSkeleton, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { formatDateTime } from '../../../shared/utils/dates'
import { useCorridorEligibleMedics } from '../hooks/useCorridorEligibleMedics'
import { useMedicAssignmentList } from '../hooks/useMedicAssignmentList'
import type { MedicCorridorAssignment } from '../types/corridors.types'
import { AssignMedicForm } from './AssignMedicForm'

interface AssignedMedicsPanelProps {
  corridorId: string
}

/**
 * The médicos working out of this corridor, with each one's consulting room number - looked up in
 * the eligible-médicos catalog, since an assignment itself doesn't carry it - plus assigning
 * another one from a dialog.
 */
export function AssignedMedicsPanel({ corridorId }: AssignedMedicsPanelProps) {
  const { t, i18n } = useTranslation()
  const showToast = useShowToast()
  const { items: assignments, page, totalPages, isLoading, listError, setPage, refetch } =
    useMedicAssignmentList(corridorId)
  const {
    items: eligibleMedics,
    isLoading: isLoadingEligibleMedics,
    loadError: eligibleMedicsError,
    refetch: refetchEligibleMedics,
  } = useCorridorEligibleMedics()
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false)

  const roomNumbersByMedicId = useMemo(
    () => new Map(eligibleMedics.map((medic) => [medic.medicId, medic.consultingRoomNumber])),
    [eligibleMedics],
  )

  const handleAssigned = (assignment: MedicCorridorAssignment) => {
    setIsAssignDialogOpen(false)
    showToast(t('corridors.assign.success', { medic: `${assignment.medicFirstName} ${assignment.medicLastName}` }))
    refetch()
    refetchEligibleMedics()
  }

  const assignAction = (
    <Button size="sm" icon={UserPlus} onClick={() => setIsAssignDialogOpen(true)}>
      {t('corridors.assign.open')}
    </Button>
  )

  return (
    <Panel title={t('corridors.medics.title')} description={t('corridors.medics.description')} actions={assignAction} isFlush>
      {listError && (
        <PanelBody>
          <InlineAlert>{t('corridors.medics.errors.listGeneric')}</InlineAlert>
        </PanelBody>
      )}
      {!listError && isLoading && <ListSkeleton label={t('corridors.medics.loading')} itemCount={2} />}
      {!listError && !isLoading && assignments.length === 0 && (
        <EmptyState icon={UsersRound} title={t('corridors.medics.empty')} description={t('corridors.medics.emptyDescription')} />
      )}
      {!listError && !isLoading && assignments.length > 0 && (
        <>
          <ul className="divide-y divide-border">
            {assignments.map((assignment) => {
              const roomNumber = roomNumbersByMedicId.get(assignment.medicId)
              return (
                <li key={assignment.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                  <span className="flex min-w-14 shrink-0 flex-col items-center rounded-md bg-primary-subtle px-2 py-1.5 text-primary">
                    <span className="text-xs">{t('corridors.rooms.roomLabel')}</span>
                    <span className="text-lg leading-tight font-semibold tabular-nums">
                      {roomNumber ?? t('corridors.medics.noRoomNumber')}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-text">
                      {assignment.medicFirstName} {assignment.medicLastName}
                    </span>
                    <span className="text-xs text-text-muted">
                      {t('corridors.medics.assignedAt', { date: formatDateTime(assignment.assignedAt, i18n.language) })}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Dialog
        isOpen={isAssignDialogOpen}
        onClose={() => setIsAssignDialogOpen(false)}
        title={t('corridors.assign.title')}
        description={t('corridors.assign.subtitle')}
        size="lg"
      >
        <AssignMedicForm
          corridorId={corridorId}
          eligibleMedics={eligibleMedics}
          isLoadingEligibleMedics={isLoadingEligibleMedics}
          eligibleMedicsError={eligibleMedicsError}
          onAssigned={handleAssigned}
          onCancel={() => setIsAssignDialogOpen(false)}
        />
      </Dialog>
    </Panel>
  )
}
