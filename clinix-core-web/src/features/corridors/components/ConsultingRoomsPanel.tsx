import { useState } from 'react'
import { DoorOpen, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Button, Dialog, EmptyState, InlineAlert, ListSkeleton, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { useConsultingRoomList } from '../hooks/useConsultingRoomList'
import type { ConsultingRoom } from '../types/corridors.types'
import { CreateConsultingRoomForm } from './CreateConsultingRoomForm'

interface ConsultingRoomsPanelProps {
  corridorId: string
}

/** A corridor's consulting rooms, as a grid of their numbers, plus registering a new one. */
export function ConsultingRoomsPanel({ corridorId }: ConsultingRoomsPanelProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { items: consultingRooms, page, totalPages, isLoading, listError, setPage, refetch } =
    useConsultingRoomList(corridorId)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const handleCreated = (consultingRoom: ConsultingRoom) => {
    setIsCreateDialogOpen(false)
    showToast(t('corridors.rooms.success', { number: consultingRoom.number }))
    refetch()
  }

  const addAction = (
    <Button size="sm" icon={Plus} onClick={() => setIsCreateDialogOpen(true)}>
      {t('corridors.rooms.add')}
    </Button>
  )

  return (
    <Panel title={t('corridors.rooms.title')} description={t('corridors.rooms.description')} actions={addAction} isFlush>
      {listError && (
        <PanelBody>
          <InlineAlert>{t('corridors.rooms.errors.listGeneric')}</InlineAlert>
        </PanelBody>
      )}
      {!listError && isLoading && <ListSkeleton label={t('corridors.rooms.loading')} itemCount={2} />}
      {!listError && !isLoading && consultingRooms.length === 0 && (
        <EmptyState icon={DoorOpen} title={t('corridors.rooms.empty')} description={t('corridors.rooms.emptyDescription')} />
      )}
      {!listError && !isLoading && consultingRooms.length > 0 && (
        <>
          <PanelBody>
            <ul aria-label={t('corridors.rooms.title')} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {consultingRooms.map((consultingRoom) => (
                <li
                  key={consultingRoom.id}
                  className="flex flex-col items-center rounded-md border border-border bg-surface-muted px-2 py-3"
                >
                  <span className="text-xs text-text-muted">{t('corridors.rooms.roomLabel')}</span>
                  <span className="text-xl font-semibold text-text tabular-nums">{consultingRoom.number}</span>
                </li>
              ))}
            </ul>
          </PanelBody>
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title={t('corridors.rooms.createTitle')}
        description={t('corridors.rooms.createSubtitle')}
        size="sm"
      >
        <CreateConsultingRoomForm
          corridorId={corridorId}
          onCreated={handleCreated}
          onCancel={() => setIsCreateDialogOpen(false)}
        />
      </Dialog>
    </Panel>
  )
}
