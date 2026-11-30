import { useTranslation } from 'react-i18next'
import { useMedicOptions } from '../hooks/useMedicOptions'

interface MedicSelectorProps {
  selectedMedicId: string | null
  onSelectMedic: (medicId: string) => void
}

/** `admin`-only picker for which médico to configure - any médico account, per `MedicAccessGuard`
 * allowing `admin` to configure any médico in clinic mode (see `medicAccessRules.ts`). */
export function MedicSelector({ selectedMedicId, onSelectMedic }: MedicSelectorProps) {
  const { t } = useTranslation()
  const { medics, isLoading, loadError } = useMedicOptions()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('medicConfiguration.selector.loading')}</p>
  }

  if (loadError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {t('medicConfiguration.selector.errors.loadFailed')}
      </p>
    )
  }

  if (medics.length === 0) {
    return <p className="text-sm text-text-muted">{t('medicConfiguration.selector.noMedics')}</p>
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="medicSelector" className="text-sm font-medium text-text">
        {t('medicConfiguration.selector.label')}
      </label>
      <select
        id="medicSelector"
        value={selectedMedicId ?? ''}
        onChange={(event) => onSelectMedic(event.target.value)}
        className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
      >
        <option value="" disabled>
          {t('medicConfiguration.selector.placeholder')}
        </option>
        {medics.map((medic) => (
          <option key={medic.id} value={medic.id}>
            {medic.firstName} {medic.lastName}
          </option>
        ))}
      </select>
    </div>
  )
}
