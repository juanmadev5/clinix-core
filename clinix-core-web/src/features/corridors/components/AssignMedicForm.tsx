import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Search, UserRoundX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import {
  Button,
  EmptyState,
  Field,
  FieldSkeleton,
  FormActions,
  InlineAlert,
  joinClassNames,
  TextInput,
} from '../../../shared/ui'
import { useAssignMedic } from '../hooks/useAssignMedic'
import { useCorridorDirectory } from '../hooks/useCorridorDirectory'
import {
  CORRIDOR_NOT_FOUND_CODE,
  MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE,
  MEDIC_NOT_FOUND_CODE,
} from '../services/corridorErrorCodes'
import type { CorridorEligibleMedic, MedicCorridorAssignment } from '../types/corridors.types'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

const ASSIGN_ERROR_MESSAGE_KEYS: Record<string, string> = {
  [MEDIC_NOT_ELIGIBLE_FOR_CORRIDOR_ASSIGNMENT_CODE]: 'corridors.assign.errors.notEligible',
  [MEDIC_NOT_FOUND_CODE]: 'corridors.assign.errors.medicNotFound',
  [CORRIDOR_NOT_FOUND_CODE]: 'corridors.errors.corridorNotFound',
}

function getAssignErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  return t(ASSIGN_ERROR_MESSAGE_KEYS[error.code] ?? 'corridors.assign.errors.generic')
}

function formatMedicName(medic: CorridorEligibleMedic): string {
  return `${medic.firstName} ${medic.lastName}`
}

function matchesSearch(medic: CorridorEligibleMedic, normalizedSearch: string): boolean {
  if (normalizedSearch.length === 0) {
    return true
  }
  return (
    formatMedicName(medic).toLocaleLowerCase().includes(normalizedSearch) ||
    String(medic.consultingRoomNumber).includes(normalizedSearch)
  )
}

interface AssignMedicFormProps {
  corridorId: string
  eligibleMedics: CorridorEligibleMedic[]
  isLoadingEligibleMedics: boolean
  eligibleMedicsError: AppError | null
  onAssigned: (assignment: MedicCorridorAssignment) => void
  onCancel: () => void
}

/**
 * Picks the médico to assign to this corridor from every eligible one (only médicos with a
 * consulting room number are), filterable by name or room. Each option says where that médico
 * works today, and picking one already assigned to another corridor warns that assigning moves
 * them - a médico works out of exactly one corridor at a time.
 */
export function AssignMedicForm({
  corridorId,
  eligibleMedics,
  isLoadingEligibleMedics,
  eligibleMedicsError,
  onAssigned,
  onCancel,
}: AssignMedicFormProps) {
  const { t } = useTranslation()
  const { assignMedic, isAssigning, assignError } = useAssignMedic(corridorId)
  const { items: corridors } = useCorridorDirectory()
  const [search, setSearch] = useState('')
  const [selectedMedicId, setSelectedMedicId] = useState<string | null>(null)

  const corridorNamesById = useMemo(
    () => new Map(corridors.map((corridor) => [corridor.id, corridor.name])),
    [corridors],
  )
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const visibleMedics = eligibleMedics.filter((medic) => matchesSearch(medic, normalizedSearch))
  const selectedMedic = eligibleMedics.find((medic) => medic.medicId === selectedMedicId) ?? null
  const selectedMedicPreviousCorridorId =
    selectedMedic?.corridorId && selectedMedic.corridorId !== corridorId ? selectedMedic.corridorId : null

  const describeCurrentCorridor = (medic: CorridorEligibleMedic): string => {
    if (medic.corridorId === null) {
      return t('corridors.assign.noCorridor')
    }
    if (medic.corridorId === corridorId) {
      return t('corridors.assign.alreadyHere')
    }
    const corridorName = corridorNamesById.get(medic.corridorId)
    return corridorName ? t('corridors.assign.inCorridor', { name: corridorName }) : t('corridors.assign.inOtherCorridor')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedMedicId) {
      return
    }
    const assignment = await assignMedic(selectedMedicId)
    if (assignment) {
      onAssigned(assignment)
    }
  }

  const assignErrorMessage = getAssignErrorMessage(assignError, t)

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4" noValidate>
      {isLoadingEligibleMedics && <FieldSkeleton label={t('corridors.assign.loading')} />}
      {!isLoadingEligibleMedics && eligibleMedicsError && <InlineAlert>{t('corridors.assign.errors.listGeneric')}</InlineAlert>}
      {!isLoadingEligibleMedics && !eligibleMedicsError && eligibleMedics.length === 0 && (
        <EmptyState
          icon={UserRoundX}
          title={t('corridors.assign.noEligibleTitle')}
          description={t('corridors.assign.noEligibleDescription')}
        />
      )}

      {!isLoadingEligibleMedics && !eligibleMedicsError && eligibleMedics.length > 0 && (
        <>
          <Field label={t('corridors.assign.searchLabel')} isLabelHidden>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <TextInput
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('corridors.assign.searchPlaceholder')}
                className="w-full pl-9"
              />
            </div>
          </Field>

          <fieldset className="flex flex-col">
            <legend className="mb-2 text-sm font-medium text-text">{t('corridors.assign.medicLegend')}</legend>
            {visibleMedics.length === 0 && (
              <p className="rounded-md border border-border px-3 py-4 text-center text-sm text-text-muted">
                {t('corridors.assign.noSearchResults')}
              </p>
            )}
            {visibleMedics.length > 0 && (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-md border border-border">
                {visibleMedics.map((medic) => {
                  const isAlreadyHere = medic.corridorId === corridorId
                  const isSelected = medic.medicId === selectedMedicId
                  return (
                    <li key={medic.medicId}>
                      <label
                        className={joinClassNames(
                          'flex min-h-14 items-center gap-3 px-3 py-2.5',
                          isAlreadyHere ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-surface-muted',
                          isSelected && 'bg-primary-subtle',
                        )}
                      >
                        <input
                          type="radio"
                          name="medicId"
                          value={medic.medicId}
                          checked={isSelected}
                          disabled={isAlreadyHere}
                          onChange={() => setSelectedMedicId(medic.medicId)}
                          className="size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium text-text">{formatMedicName(medic)}</span>
                          <span className="truncate text-xs text-text-muted">{describeCurrentCorridor(medic)}</span>
                        </span>
                        <span className="shrink-0 text-sm text-text-muted tabular-nums">
                          {t('corridors.assign.roomNumber', { number: medic.consultingRoomNumber })}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </fieldset>

          {selectedMedic && selectedMedicPreviousCorridorId && (
            <InlineAlert tone="warning">
              {t('corridors.assign.moveWarning', {
                medic: formatMedicName(selectedMedic),
                corridor: corridorNamesById.get(selectedMedicPreviousCorridorId) ?? t('corridors.assign.anotherCorridor'),
              })}
            </InlineAlert>
          )}
        </>
      )}

      {assignErrorMessage && <InlineAlert>{assignErrorMessage}</InlineAlert>}

      <FormActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button
          type="submit"
          variant="primary"
          disabled={selectedMedicId === null}
          isLoading={isAssigning}
          loadingLabel={t('corridors.assign.submitting')}
        >
          {selectedMedicPreviousCorridorId ? t('corridors.assign.submitMove') : t('corridors.assign.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
