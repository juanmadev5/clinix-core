import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/hooks/useAuth'
import { canSelectAnyMedic } from '../medicAccessRules'
import { MedicScheduleEditor } from './MedicScheduleEditor'
import { MedicSelector } from './MedicSelector'
import { MedicSpecialtyEnablementEditor } from './MedicSpecialtyEnablementEditor'

/**
 * The médico configuration screen: schedule and specialty-enablement editors for one médico. An
 * `admin` picks which médico to configure via `MedicSelector` (any médico, per
 * `canSelectAnyMedic`); a `medic` always configures themselves, with no picker shown.
 */
export function MedicConfigurationPage() {
  const { t } = useTranslation()
  const { user: actingUser } = useAuth()
  const [selectedMedicId, setSelectedMedicId] = useState<string | null>(null)

  if (!actingUser) {
    return null
  }

  const canPickAnyMedic = canSelectAnyMedic(actingUser.role)
  const targetMedicId = canPickAnyMedic ? selectedMedicId : actingUser.id

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-semibold text-text">{t('medicConfiguration.title')}</h1>
        <p className="mt-1 text-sm text-text-muted">{t('medicConfiguration.subtitle')}</p>
      </div>

      {canPickAnyMedic && <MedicSelector selectedMedicId={selectedMedicId} onSelectMedic={setSelectedMedicId} />}

      {targetMedicId ? (
        <>
          <section className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold text-text">{t('medicConfiguration.schedule.title')}</h2>
              <p className="mt-1 text-sm text-text-muted">{t('medicConfiguration.schedule.subtitle')}</p>
            </div>
            <MedicScheduleEditor medicId={targetMedicId} />
          </section>

          <section className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold text-text">{t('medicConfiguration.specialties.title')}</h2>
              <p className="mt-1 text-sm text-text-muted">{t('medicConfiguration.specialties.subtitle')}</p>
            </div>
            <MedicSpecialtyEnablementEditor medicId={targetMedicId} />
          </section>
        </>
      ) : (
        <p className="text-sm text-text-muted">{t('medicConfiguration.selector.noneSelected')}</p>
      )}
    </div>
  )
}
