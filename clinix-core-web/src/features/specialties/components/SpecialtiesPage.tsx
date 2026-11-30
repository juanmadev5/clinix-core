import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/hooks/useAuth'
import { PaginationControls } from '../../../shared/components/PaginationControls'
import { useSpecialtyList } from '../hooks/useSpecialtyList'
import { canCreateSpecialty } from '../specialtyAccessRules'
import { CreateSpecialtyForm } from './CreateSpecialtyForm'
import { SpecialtyListTable } from './SpecialtyListTable'

/**
 * The specialties-management screen: creating a new institution-defined specialty (only shown
 * to a role that may attempt it, per `canCreateSpecialty`) and browsing the existing ones.
 */
export function SpecialtiesPage() {
  const { t } = useTranslation()
  const { user: actingUser } = useAuth()
  const { specialties, page, totalPages, isLoading, listError, setPage, refetch } = useSpecialtyList()

  const handleCreated = () => {
    refetch()
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-4 sm:p-6">
      {actingUser && canCreateSpecialty(actingUser.role) && (
        <section className="flex flex-col gap-4">
          <div>
            <h1 className="text-xl font-semibold text-text">{t('specialties.create.title')}</h1>
            <p className="mt-1 text-sm text-text-muted">{t('specialties.create.subtitle')}</p>
          </div>
          <CreateSpecialtyForm onCreated={handleCreated} />
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">{t('specialties.list.title')}</h2>
          <p className="mt-1 text-sm text-text-muted">{t('specialties.list.subtitle')}</p>
        </div>

        {listError ? (
          <p className="text-sm text-danger" role="alert">
            {t('specialties.list.errors.generic')}
          </p>
        ) : (
          <>
            <SpecialtyListTable specialties={specialties} isLoading={isLoading} />
            <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  )
}
