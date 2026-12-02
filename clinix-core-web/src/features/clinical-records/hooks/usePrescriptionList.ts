import { useCallback } from 'react'
import { clinicalRecordsService } from '../services'
import type { Prescription } from '../types/clinicalRecords.types'
import { usePatientRecordPagedList } from './usePatientRecordPagedList'
import type { PatientRecordPagedList } from './usePatientRecordPagedList'

type UsePrescriptionListResult = Omit<PatientRecordPagedList<Prescription>, 'items'> & {
  prescriptions: Prescription[]
}

/** The prescriptions listing for one patient - `PrescriptionsSection` reads `prescriptions`/
 * pagination state, never touching `ClinicalRecordsService` directly. */
export function usePrescriptionList(patientId: string): UsePrescriptionListResult {
  const fetchPage = useCallback(
    (page: number, pageSize: number, accessToken: string) =>
      clinicalRecordsService.listPrescriptions(patientId, page, pageSize, accessToken),
    [patientId],
  )
  const { items, ...pagedList } = usePatientRecordPagedList(fetchPage)
  return { prescriptions: items, ...pagedList }
}
