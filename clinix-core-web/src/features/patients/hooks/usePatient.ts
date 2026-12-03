import { useEffect, useState } from 'react'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'
import { useAuth } from '../../auth/hooks/useAuth'
import { patientsService } from '../services'
import type { Patient } from '../types/patients.types'

interface PatientLoadResult {
  patientId: string
  patient?: Patient
  error?: AppError
}

interface UsePatientResult {
  patient: Patient | null
  isLoading: boolean
  loadError: AppError | null
}

/**
 * One patient's identification by id. When the caller already holds that patient (e.g. carried in
 * router state from the patient list), it's used as-is and nothing is fetched; otherwise it's
 * loaded via `GET /api/v1/patients/{patient_id}`. Results are keyed by the id they were loaded
 * for, so switching to another patient never shows the previous one, even for a moment.
 */
export function usePatient(patientId: string, knownPatient: Patient | undefined): UsePatientResult {
  const { accessToken } = useAuth()
  const [loadResult, setLoadResult] = useState<PatientLoadResult | null>(null)
  const hasKnownPatient = knownPatient !== undefined

  useEffect(() => {
    if (!accessToken || hasKnownPatient) {
      return
    }
    let isLatestRequest = true

    async function fetchPatient() {
      if (!accessToken) {
        return
      }
      try {
        const patient = await patientsService.getPatient(patientId, accessToken)
        if (isLatestRequest) {
          setLoadResult({ patientId, patient })
        }
      } catch (error) {
        if (isLatestRequest) {
          setLoadResult({ patientId, error: toAppError(error) })
        }
      }
    }

    void fetchPatient()

    return () => {
      isLatestRequest = false
    }
  }, [accessToken, patientId, hasKnownPatient])

  if (knownPatient) {
    return { patient: knownPatient, isLoading: false, loadError: null }
  }

  const currentResult = loadResult?.patientId === patientId ? loadResult : null
  return {
    patient: currentResult?.patient ?? null,
    isLoading: currentResult === null,
    loadError: currentResult?.error ?? null,
  }
}
