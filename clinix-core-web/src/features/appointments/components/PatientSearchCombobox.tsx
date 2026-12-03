import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames, TextInput } from '../../../shared/ui'
import { MAXIMUM_SEARCH_LENGTH } from '../../patients/patientsValidationRules'
import type { Patient } from '../../patients/types/patients.types'
import { usePatientSearch } from '../hooks/usePatientSearch'

const NO_ACTIVE_OPTION = -1

interface PatientSearchComboboxProps {
  selectedPatient: Patient | null
  onSelectedPatientChange: (patient: Patient | null) => void
  onBlur?: () => void
}

function formatPatientOption(patient: Patient): string {
  return `${patient.fullName} (${patient.documentId})`
}

/** Moves the highlighted option one step, wrapping at both ends. */
function getNextActiveIndex(currentIndex: number, step: 1 | -1, optionCount: number): number {
  if (currentIndex === NO_ACTIVE_OPTION) {
    return step === 1 ? 0 : optionCount - 1
  }
  return (currentIndex + step + optionCount) % optionCount
}

/**
 * Search-as-you-type patient picker (WAI-ARIA combobox with a listbox popup): typing queries the
 * registry by name or document id, ArrowDown/ArrowUp move through the suggestions, Enter picks the
 * highlighted one, Escape closes the list. Typing again after a pick clears it, so the field never
 * shows one patient while another is selected. Meant to sit inside a `Field`, which labels it.
 */
export function PatientSearchCombobox({ selectedPatient, onSelectedPatientChange, onBlur }: PatientSearchComboboxProps) {
  const { t } = useTranslation()
  const listboxId = useId()
  const optionIdPrefix = useId()
  const [queryText, setQueryText] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(NO_ACTIVE_OPTION)
  const { patients, isLoading, loadError } = usePatientSearch(queryText, isOpen)

  const inputValue = selectedPatient ? formatPatientOption(selectedPatient) : queryText
  const visibleActiveIndex = activeIndex < patients.length ? activeIndex : NO_ACTIVE_OPTION
  const activeOptionId = visibleActiveIndex === NO_ACTIVE_OPTION ? undefined : `${optionIdPrefix}-${visibleActiveIndex}`

  const open = () => {
    setIsOpen(true)
    setActiveIndex(NO_ACTIVE_OPTION)
  }

  const close = () => {
    setIsOpen(false)
    setActiveIndex(NO_ACTIVE_OPTION)
  }

  const selectPatient = (patient: Patient) => {
    onSelectedPatientChange(patient)
    setQueryText('')
    close()
  }

  const handleTextChange = (nextText: string) => {
    if (selectedPatient) {
      onSelectedPatientChange(null)
    }
    setQueryText(nextText)
    open()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        open()
        return
      }
      if (patients.length > 0) {
        setActiveIndex(getNextActiveIndex(visibleActiveIndex, event.key === 'ArrowDown' ? 1 : -1, patients.length))
      }
      return
    }
    if (event.key === 'Enter' && isOpen) {
      // Never submits the surrounding form while the list is open - Enter there means "pick".
      event.preventDefault()
      const activePatient = patients[visibleActiveIndex]
      if (activePatient) {
        selectPatient(activePatient)
      }
      return
    }
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      close()
    }
  }

  let statusMessage: string | null = null
  if (isLoading) {
    statusMessage = t('appointments.book.patientSearch.loading')
  } else if (loadError) {
    statusMessage = t('appointments.book.patientSearch.loadFailed')
  } else if (patients.length === 0) {
    statusMessage = t('appointments.book.patientSearch.noMatches')
  }

  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
      />
      <TextInput
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={isOpen ? activeOptionId : undefined}
        value={inputValue}
        maxLength={MAXIMUM_SEARCH_LENGTH}
        placeholder={t('appointments.book.patientSearch.placeholder')}
        onChange={(event) => handleTextChange(event.target.value)}
        onFocus={open}
        onClick={open}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          close()
          onBlur?.()
        }}
        className="w-full pl-9"
      />
      {isOpen && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-floating">
          <ul id={listboxId} role="listbox" aria-label={t('appointments.book.patientSearch.listLabel')} className="max-h-64 overflow-y-auto py-1">
            {!isLoading &&
              patients.map((patient, index) => (
                <li
                  key={patient.id}
                  id={`${optionIdPrefix}-${index}`}
                  role="option"
                  aria-selected={index === visibleActiveIndex}
                  // Keeps focus in the input, so picking with the pointer never blurs (and closes) it first.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectPatient(patient)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={joinClassNames(
                    'flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 text-sm',
                    index === visibleActiveIndex && 'bg-primary-subtle',
                  )}
                >
                  <span className="truncate font-medium text-text">{patient.fullName}</span>
                  <span className="shrink-0 text-xs text-text-muted">{patient.documentId}</span>
                </li>
              ))}
          </ul>
          {statusMessage && (
            <p role="status" className="px-3 py-2 text-sm text-text-muted">
              {statusMessage}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
