import { useTranslation } from 'react-i18next'
import { Field, FieldSkeleton, InlineAlert, Select } from '../../../shared/ui'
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
    return <FieldSkeleton label={t('medicConfiguration.selector.loading')} />
  }

  if (loadError) {
    return <InlineAlert>{t('medicConfiguration.selector.errors.loadFailed')}</InlineAlert>
  }

  if (medics.length === 0) {
    return <InlineAlert tone="info">{t('medicConfiguration.selector.noMedics')}</InlineAlert>
  }

  return (
    <Field label={t('medicConfiguration.selector.label')} className="sm:max-w-sm">
      <Select value={selectedMedicId ?? ''} onChange={(event) => onSelectMedic(event.target.value)}>
        <option value="" disabled>
          {t('medicConfiguration.selector.placeholder')}
        </option>
        {medics.map((medic) => (
          <option key={medic.id} value={medic.id}>
            {medic.firstName} {medic.lastName}
          </option>
        ))}
      </Select>
    </Field>
  )
}
