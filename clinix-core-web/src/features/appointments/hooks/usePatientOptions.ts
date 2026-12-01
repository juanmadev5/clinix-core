import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { patientsService } from '../../patients/services'
import type { Patient } from '../../patients/types/patients.types'

/** clinix-core-server doesn't expose a patient search-by-name/document-id endpoint - only
 * `GET /api/v1/patients`, paginated, max `page_size=100`. The booking form's patient picker
 * therefore fetches one page at that documented maximum and filters it client-side (see
 * `BookAppointmentForm.tsx`) - a known, accepted limitation that doesn't scale past 100 patients,
 * not something this feature can fix without a dedicated search endpoint. */
const MAX_PATIENT_PAGE_SIZE = 100
const FIRST_PAGE = 1

interface UsePatientOptionsResult {
  patients: Patient[]
  isLoading: boolean
  loadError: AppError | null
}

/**
 * Lists registered patients for the booking form's patient picker - reuses `PatientsService`
 * (the already-built `patients` feature) rather than re-implementing `GET /api/v1/patients`,
 * since `reception`/`medic`/`special` already share the exact same list access as this feature.
 */
export function usePatientOptions(): UsePatientOptionsResult {
  const { accessToken } = useAuth()
  const [patients, setPatients] = useState<Patient[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<AppError | null>(null)

  useEffect(() => {
    if (!accessToken) {
      return
    }
    let isLatestRequest = true

    async function fetchPatients() {
      if (!accessToken) {
        return
      }
      setIsLoading(true)
      setLoadError(null)
      try {
        const result = await patientsService.listPatients(FIRST_PAGE, MAX_PATIENT_PAGE_SIZE, accessToken)
        if (!isLatestRequest) {
          return
        }
        setPatients(result.items)
      } catch (error) {
        if (!isLatestRequest) {
          return
        }
        setLoadError(toAppError(error))
      } finally {
        if (isLatestRequest) {
          setIsLoading(false)
        }
      }
    }

    void fetchPatients()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken])

  return { patients, isLoading, loadError }
}
