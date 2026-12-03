import { useState } from 'react'
import { UserCog } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, PageContainer, PageHeader, Panel } from '../../../shared/ui'
import { useAuth } from '../../auth/hooks/useAuth'
import { canSelectAnyMedic } from '../medicAccessRules'
import { MedicConsultingRoomNumberEditor } from './MedicConsultingRoomNumberEditor'
import { MedicScheduleEditor } from './MedicScheduleEditor'
import { MedicSelector } from './MedicSelector'
import { MedicSpecialtyEnablementEditor } from './MedicSpecialtyEnablementEditor'

/**
 * The médico configuration screen: schedule, specialty-enablement and consulting-room-number
 * editors for one médico. An
 * `admin` picks which médico to configure via `MedicSelector` (any médico, per
 * `canSelectAnyMedic`); a `medic` always configures themselves, with no picker shown. Every editor
 * is keyed by the médico's id, so switching médico never carries unsaved edits across.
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
    <PageContainer width="narrow">
      <PageHeader title={t('medicConfiguration.title')} description={t('medicConfiguration.subtitle')} />

      {canPickAnyMedic && (
        <Panel>
          <MedicSelector selectedMedicId={selectedMedicId} onSelectMedic={setSelectedMedicId} />
        </Panel>
      )}

      {targetMedicId && (
        <>
          <Panel
            isFlush
            title={t('medicConfiguration.schedule.title')}
            description={t('medicConfiguration.schedule.subtitle')}
          >
            <MedicScheduleEditor key={targetMedicId} medicId={targetMedicId} />
          </Panel>
          <Panel
            isFlush
            title={t('medicConfiguration.specialties.title')}
            description={t('medicConfiguration.specialties.subtitle')}
          >
            <MedicSpecialtyEnablementEditor key={targetMedicId} medicId={targetMedicId} />
          </Panel>
          <Panel
            title={t('medicConfiguration.consultingRoom.title')}
            description={t('medicConfiguration.consultingRoom.subtitle')}
          >
            <MedicConsultingRoomNumberEditor key={targetMedicId} medicId={targetMedicId} />
          </Panel>
        </>
      )}

      {!targetMedicId && (
        <Panel>
          <EmptyState icon={UserCog} title={t('medicConfiguration.selector.noneSelected')} />
        </Panel>
      )}
    </PageContainer>
  )
}
