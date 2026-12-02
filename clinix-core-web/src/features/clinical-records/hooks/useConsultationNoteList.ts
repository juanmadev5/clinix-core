import { useCallback } from 'react'
import { clinicalRecordsService } from '../services'
import type { ConsultationNote } from '../types/clinicalRecords.types'
import { usePatientRecordPagedList } from './usePatientRecordPagedList'
import type { PatientRecordPagedList } from './usePatientRecordPagedList'

type UseConsultationNoteListResult = Omit<PatientRecordPagedList<ConsultationNote>, 'items'> & {
  notes: ConsultationNote[]
}

/** The consultation-notes listing for one patient - `ConsultationNotesSection` reads `notes`/
 * pagination state, never touching `ClinicalRecordsService` directly. */
export function useConsultationNoteList(patientId: string): UseConsultationNoteListResult {
  const fetchPage = useCallback(
    (page: number, pageSize: number, accessToken: string) =>
      clinicalRecordsService.listConsultationNotes(patientId, page, pageSize, accessToken),
    [patientId],
  )
  const { items, ...pagedList } = usePatientRecordPagedList(fetchPage)
  return { notes: items, ...pagedList }
}
