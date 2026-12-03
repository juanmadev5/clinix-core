import { useCallback } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useParams } from 'react-router-dom'
import { buildCorridorDetailPath, ROUTE_PATHS } from '../../../app/routePaths'
import { useAuth } from '../../auth/hooks/useAuth'
import { CORRIDOR_MANAGEMENT_ROLES } from '../../corridors/corridorAccessRules'
import { buildCorridorLocationState, getRoutedCorridor } from '../../corridors/corridorLocationState'
import { isValidCorridorId } from '../../corridors/corridorsValidationRules'
import { useCorridorName } from '../../corridors/hooks/useCorridorName'
import { useCorridorBoard } from '../hooks/useCorridorBoard'
import { useForcedDarkTheme } from '../hooks/useForcedDarkTheme'
import { useSpeechAnnouncer } from '../hooks/useSpeechAnnouncer'
import { CORRIDOR_NOT_FOUND_CODE } from '../services/queueErrorCodes'
import type { MedicQueue, QueueUpdate } from '../types/queue.types'
import { BoardClock } from './BoardClock'
import { BoardConnectionIndicator } from './BoardConnectionIndicator'
import { BoardControls } from './BoardControls'
import { ConsultingRoomTile } from './ConsultingRoomTile'
import { NowCallingPanel } from './NowCallingPanel'
import { VoiceAnnouncementPrompt } from './VoiceAnnouncementPrompt'

/** Rooms read left to right in number order, the way they're laid out along a corridor; a médico
 * without a number (not normally assignable) goes last. */
function compareByConsultingRoomNumber(first: MedicQueue, second: MedicQueue): number {
  return (first.consultingRoomNumber ?? Number.MAX_SAFE_INTEGER) - (second.consultingRoomNumber ?? Number.MAX_SAFE_INTEGER)
}

function BoardMessage({ title, description }: { title: string; description?: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-board-gap text-center">
      <p className="text-board-heading font-semibold">{title}</p>
      {description && <p className="max-w-3xl text-board-body text-text-muted">{description}</p>}
    </div>
  )
}

/**
 * The waiting-room screen ("sala de espera") for one corridor, rendered outside the app shell for
 * a TV: header with the corridor, a live clock and the real-time link state; the latest call,
 * large; and a tile per consulting room. Kept current over SignalR (see
 * `useCorridorBoard`), announcing each call by voice once someone enables it in this tab. Always
 * dark, whatever the signed-in user's theme.
 */
export function CorridorBoardPage() {
  const { corridorId } = useParams<{ corridorId: string }>()

  if (!isValidCorridorId(corridorId)) {
    return <InvalidCorridorBoard />
  }
  return <CorridorBoard key={corridorId} corridorId={corridorId} />
}

function BoardFrame({ children }: { children: ReactNode }) {
  useForcedDarkTheme()
  return (
    <div className="flex min-h-svh flex-col gap-board-gap bg-background p-board-inset font-sans text-text">{children}</div>
  )
}

function InvalidCorridorBoard() {
  const { t } = useTranslation()
  return (
    <BoardFrame>
      <BoardMessage title={t('queue.board.errors.invalidCorridor')} />
    </BoardFrame>
  )
}

function CorridorBoard({ corridorId }: { corridorId: string }) {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const { user } = useAuth()
  const routedCorridor = getRoutedCorridor(location.state, corridorId)
  const { corridorName } = useCorridorName(corridorId, routedCorridor)
  const { needsActivation, enable, dismiss, announce } = useSpeechAnnouncer(i18n.language)

  const announceCall = useCallback(
    (call: QueueUpdate) =>
      announce(
        t('queue.board.voice.announcement', {
          patient: call.patientFullName,
          room: call.consultingRoomNumber,
          medic: call.medicFullName,
        }),
      ),
    [announce, t],
  )
  const { queue, isLoading, loadError, recentCalls, connectionStatus } = useCorridorBoard(corridorId, announceCall)

  const canManageCorridors = user !== null && CORRIDOR_MANAGEMENT_ROLES.includes(user.role)
  const backPath = canManageCorridors ? buildCorridorDetailPath(corridorId) : ROUTE_PATHS.home
  const backState = canManageCorridors && corridorName ? buildCorridorLocationState({ id: corridorId, name: corridorName }) : undefined
  const sortedMedics = queue ? [...queue.medics].sort(compareByConsultingRoomNumber) : []

  return (
    <BoardFrame>
      <header className="group relative flex flex-wrap items-start justify-between gap-board-gap">
        <div className="flex min-w-0 flex-col">
          <span className="text-board-caption font-semibold tracking-wide text-primary uppercase">
            {t('queue.board.eyebrow')}
          </span>
          <h1 className="text-board-heading font-bold tracking-tight break-words">
            {corridorName ?? t('queue.board.genericTitle')}
          </h1>
          <BoardControls backPath={backPath} backState={backState} className="absolute top-full left-0 z-10 mt-2" />
        </div>
        <div className="flex flex-col items-end gap-1">
          <BoardClock />
          <BoardConnectionIndicator status={connectionStatus} />
        </div>
      </header>

      {isLoading && <BoardMessage title={t('queue.board.loading')} />}

      {!isLoading && !queue && (
        <BoardMessage
          title={
            loadError?.code === CORRIDOR_NOT_FOUND_CODE
              ? t('queue.board.errors.corridorNotFound')
              : t('queue.board.errors.generic')
          }
          description={t('queue.board.errors.retrying')}
        />
      )}

      {queue && (
        <main className="grid flex-1 gap-board-gap lg:grid-cols-3">
          <NowCallingPanel recentCalls={recentCalls} />
          <section aria-label={t('queue.board.roomsLabel')} className="lg:col-span-2">
            {sortedMedics.length === 0 && (
              <BoardMessage title={t('queue.board.noMedicsTitle')} description={t('queue.board.noMedicsDescription')} />
            )}
            {sortedMedics.length > 0 && (
              <ul className="grid content-start gap-board-gap sm:grid-cols-2 2xl:grid-cols-3">
                {sortedMedics.map((medicQueue) => (
                  <li key={medicQueue.medicId} className="flex flex-col *:flex-1">
                    <ConsultingRoomTile medicQueue={medicQueue} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}

      {needsActivation && (
        <VoiceAnnouncementPrompt onEnable={() => enable(t('queue.board.voice.enabledConfirmation'))} onDismiss={dismiss} />
      )}
    </BoardFrame>
  )
}
