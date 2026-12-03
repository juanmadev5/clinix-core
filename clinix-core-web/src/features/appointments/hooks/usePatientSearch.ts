import { useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { useAuth } from '../../auth/hooks/useAuth'
import { patientsService } from '../../patients/services'
import type { Patient } from '../../patients/types/patients.types'

/** A short list of suggestions is all a picker needs - the user narrows by typing more. */
const SUGGESTION_LIMIT = 8
const FIRST_PAGE = 1

interface PatientSearchResult {
  search: string
  patients: Patient[]
  error: AppError | null
}

interface UsePatientSearchResult {
  patients: Patient[]
  /** True from the moment the typed text differs from the last answered query until its answer
   * arrives - including the debounce pause, so the picker never shows stale matches as current. */
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Search-as-you-type patient suggestions for the booking form's patient picker - reuses
 * `PatientsService` (the `patients` feature) and its server-side `search` (name or document id,
 * contains). Only queries while `isEnabled` (the picker is open); an empty search returns the most
 * recently registered patients.
 */
export function usePatientSearch(searchText: string, isEnabled: boolean): UsePatientSearchResult {
  const { accessToken } = useAuth()
  const debouncedSearch = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS)
  const [result, setResult] = useState<PatientSearchResult | null>(null)

  useEffect(() => {
    if (!accessToken || !isEnabled) {
      return
    }
    let isLatestRequest = true

    async function fetchSuggestions() {
      if (!accessToken) {
        return
      }
      try {
        const page = await patientsService.listPatients(
          { search: debouncedSearch },
          FIRST_PAGE,
          SUGGESTION_LIMIT,
          accessToken,
        )
        if (isLatestRequest) {
          setResult({ search: debouncedSearch, patients: page.items, error: null })
        }
      } catch (error) {
        if (isLatestRequest) {
          setResult({ search: debouncedSearch, patients: [], error: toAppError(error) })
        }
      }
    }

    void fetchSuggestions()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, isEnabled, debouncedSearch])

  const isCurrent = result !== null && result.search === searchText.trim()
  return {
    patients: isCurrent ? result.patients : [],
    isLoading: isEnabled && !isCurrent,
    loadError: isCurrent ? result.error : null,
  }
}
