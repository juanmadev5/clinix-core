import { useCallback } from 'react'
import { clinicalRecordsService } from '../services'
import type { Attachment } from '../types/clinicalRecords.types'
import { usePatientRecordPagedList } from './usePatientRecordPagedList'
import type { PatientRecordPagedList } from './usePatientRecordPagedList'

type UseAttachmentListResult = Omit<PatientRecordPagedList<Attachment>, 'items'> & {
  attachments: Attachment[]
}

/** The attachments listing for one patient - `AttachmentsSection` reads `attachments`/pagination
 * state, never touching `ClinicalRecordsService` directly. */
export function useAttachmentList(patientId: string): UseAttachmentListResult {
  const fetchPage = useCallback(
    (page: number, pageSize: number, accessToken: string) =>
      clinicalRecordsService.listAttachments(patientId, page, pageSize, accessToken),
    [patientId],
  )
  const { items, ...pagedList } = usePatientRecordPagedList(fetchPage)
  return { attachments: items, ...pagedList }
}
