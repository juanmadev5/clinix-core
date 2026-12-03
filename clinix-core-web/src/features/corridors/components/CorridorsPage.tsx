import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { buildCorridorDetailPath } from '../../../app/routePaths'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Button, Dialog, InlineAlert, PageContainer, PageHeader, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { buildCorridorLocationState } from '../corridorLocationState'
import { useCorridorList } from '../hooks/useCorridorList'
import type { Corridor } from '../types/corridors.types'
import { CorridorListTable } from './CorridorListTable'
import { CreateCorridorForm } from './CreateCorridorForm'

/**
 * The waiting-room set-up screen for `display`: the institution's corridors, a new one from a
 * dialog - after which its own screen opens straight away, since a new corridor needs its rooms and
 * médicos next - and each corridor's way into its set-up or its board.
 */
export function CorridorsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const showToast = useShowToast()
  const { items: corridors, page, totalPages, isLoading, listError, setPage } = useCorridorList()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const handleCreated = (corridor: Corridor) => {
    setIsCreateDialogOpen(false)
    showToast(t('corridors.create.success', { name: corridor.name }))
    void navigate(buildCorridorDetailPath(corridor.id), { state: buildCorridorLocationState(corridor) })
  }

  const createAction = (
    <Button variant="primary" icon={Plus} onClick={() => setIsCreateDialogOpen(true)}>
      {t('corridors.list.newCorridor')}
    </Button>
  )

  return (
    <PageContainer>
      <PageHeader title={t('corridors.list.title')} description={t('corridors.list.subtitle')} actions={createAction} />

      <Panel isFlush>
        {listError && (
          <PanelBody>
            <InlineAlert>{t('corridors.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <CorridorListTable corridors={corridors} isLoading={isLoading} emptyStateAction={createAction} />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>

      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title={t('corridors.create.title')}
        description={t('corridors.create.subtitle')}
        size="sm"
      >
        <CreateCorridorForm onCreated={handleCreated} onCancel={() => setIsCreateDialogOpen(false)} />
      </Dialog>
    </PageContainer>
  )
}
