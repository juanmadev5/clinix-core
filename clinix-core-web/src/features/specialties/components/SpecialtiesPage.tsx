import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { Button, Dialog, InlineAlert, PageContainer, PageHeader, Panel, PanelBody, useShowToast } from '../../../shared/ui'
import { useAuth } from '../../auth/hooks/useAuth'
import { useSpecialtyList } from '../hooks/useSpecialtyList'
import { canCreateSpecialty } from '../specialtyAccessRules'
import type { Specialty } from '../types/specialties.types'
import { CreateSpecialtyForm } from './CreateSpecialtyForm'
import { SpecialtyListTable } from './SpecialtyListTable'

/**
 * The specialties-management screen: browsing the institution-defined specialties, plus a "new
 * specialty" dialog shown only to a role that may attempt it, per `canCreateSpecialty`.
 */
export function SpecialtiesPage() {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { user: actingUser } = useAuth()
  const { specialties, page, totalPages, isLoading, listError, setPage, refetch } = useSpecialtyList()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const canCreate = actingUser !== null && canCreateSpecialty(actingUser.role)

  const handleCreated = (specialty: Specialty) => {
    setIsCreateDialogOpen(false)
    showToast(t('specialties.create.success', { name: specialty.name }))
    refetch()
  }

  const createAction = canCreate && (
    <Button variant="primary" icon={Plus} onClick={() => setIsCreateDialogOpen(true)}>
      {t('specialties.list.newSpecialty')}
    </Button>
  )

  return (
    <PageContainer width="narrow">
      <PageHeader title={t('specialties.list.title')} description={t('specialties.list.subtitle')} actions={createAction} />

      <Panel isFlush>
        {listError && (
          <PanelBody>
            <InlineAlert>{t('specialties.list.errors.generic')}</InlineAlert>
          </PanelBody>
        )}
        {!listError && (
          <>
            <SpecialtyListTable specialties={specialties} isLoading={isLoading} emptyStateAction={createAction} />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Panel>

      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title={t('specialties.create.title')}
        description={t('specialties.create.subtitle')}
        size="sm"
      >
        <CreateSpecialtyForm onCreated={handleCreated} onCancel={() => setIsCreateDialogOpen(false)} />
      </Dialog>
    </PageContainer>
  )
}
