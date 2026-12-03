import { useId } from 'react'
import { BellRing, Stethoscope } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  EmptyState,
  InlineAlert,
  ListSkeleton,
  PageContainer,
  PageHeader,
  Panel,
  PanelBody,
  useShowToast,
} from '../../../shared/ui'
import { useMedicQueue } from '../hooks/useMedicQueue'
import { CurrentPatientCard } from './CurrentPatientCard'
import { getMedicQueueActionErrorMessage, getMedicQueueLoadErrorMessage } from './medicQueueErrorMessages'
import { WaitingPatientList } from './WaitingPatientList'

/**
 * The médico's attention screen for today: who they're attending (with a way into the historia
 * clínica and to finish the consultation), and their remaining patients in turno order, with the
 * "call next patient" action - which the backend only allows once the current consultation is
 * finished, so it's disabled until then, saying why. The médico decides when to call, never whom:
 * the next patient is always the next turno.
 */
export function MedicQueuePage() {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const callNextHintId = useId()
  const {
    queue,
    isLoading,
    loadError,
    callNextPatient,
    completeCurrentConsultation,
    isCallingNext,
    isCompleting,
    actionError,
  } = useMedicQueue()

  const currentPatient = queue?.currentPatient ?? null
  const waitingPatients = queue?.waitingQueue ?? []
  const isAttending = currentPatient !== null
  const hasNoOneWaiting = queue !== null && waitingPatients.length === 0

  let callNextHint: string | null = null
  if (isAttending) {
    callNextHint = t('queue.medic.callNextDisabledAttending')
  } else if (hasNoOneWaiting) {
    callNextHint = t('queue.medic.callNextDisabledEmpty')
  }

  const handleCallNext = async () => {
    const calledAppointment = await callNextPatient()
    if (calledAppointment) {
      showToast(t('queue.medic.callNextSuccess', { patient: calledAppointment.patientFullName }))
    }
  }

  const handleComplete = async () => {
    const completedAppointment = await completeCurrentConsultation()
    if (completedAppointment) {
      showToast(t('queue.medic.completeSuccess', { patient: completedAppointment.patientFullName }))
    }
  }

  const callNextAction = (
    <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
      <Button
        variant={isAttending ? 'secondary' : 'primary'}
        icon={BellRing}
        onClick={() => void handleCallNext()}
        disabled={queue === null || callNextHint !== null}
        isLoading={isCallingNext}
        loadingLabel={t('queue.medic.callingNext')}
        aria-describedby={callNextHint ? callNextHintId : undefined}
      >
        {t('queue.medic.callNext')}
      </Button>
      {callNextHint && (
        <p id={callNextHintId} className="max-w-xs text-xs text-text-muted sm:text-right">
          {callNextHint}
        </p>
      )}
    </div>
  )

  const consultingRoomNumber = queue?.consultingRoomNumber ?? null
  const description =
    consultingRoomNumber !== null
      ? t('queue.medic.subtitleWithRoom', { room: consultingRoomNumber })
      : t('queue.medic.subtitle')

  return (
    <PageContainer>
      <PageHeader title={t('queue.medic.title')} description={description} actions={callNextAction} />

      {actionError && <InlineAlert>{getMedicQueueActionErrorMessage(actionError, t)}</InlineAlert>}

      {isLoading && (
        <Panel isFlush>
          <ListSkeleton label={t('queue.medic.loading')} itemCount={2} />
        </Panel>
      )}

      {!isLoading && !queue && loadError && <InlineAlert>{getMedicQueueLoadErrorMessage(loadError, t)}</InlineAlert>}

      {queue && (
        <div className="grid items-start gap-6 lg:grid-cols-5">
          <Panel title={t('queue.medic.currentPanelTitle')} className="lg:col-span-3">
            {currentPatient && (
              <CurrentPatientCard
                key={currentPatient.appointmentId}
                currentPatient={currentPatient}
                onComplete={() => void handleComplete()}
                isCompleting={isCompleting}
              />
            )}
            {!currentPatient && (
              <EmptyState
                icon={Stethoscope}
                title={t('queue.medic.notAttendingTitle')}
                description={
                  hasNoOneWaiting ? t('queue.medic.notAttendingDoneDescription') : t('queue.medic.notAttendingDescription')
                }
              />
            )}
          </Panel>

          <Panel
            title={t('queue.medic.waitingPanelTitle', { count: waitingPatients.length })}
            isFlush
            className="lg:col-span-2"
          >
            {loadError && (
              <PanelBody>
                <InlineAlert tone="warning">{t('queue.medic.errors.staleData')}</InlineAlert>
              </PanelBody>
            )}
            <WaitingPatientList waitingPatients={waitingPatients} />
          </Panel>
        </div>
      )}
    </PageContainer>
  )
}
