import { useCallback, useState } from 'react'
import { clinicalRecordsService } from '../services'
import type { MedicalBackgroundEntry } from '../types/clinicalRecords.types'
import { FIRST_PAGE, usePatientRecordPagedList } from './usePatientRecordPagedList'
import type { PatientRecordPagedList } from './usePatientRecordPagedList'

type UseMedicalBackgroundEntryListResult = Omit<PatientRecordPagedList<MedicalBackgroundEntry>, 'items'> & {
  entries: MedicalBackgroundEntry[]
  includeInactive: boolean
  setIncludeInactive: (includeInactive: boolean) => void
}

/**
 * The medical-background listing for one patient, plus the `includeInactive` toggle this
 * sub-resource alone needs - defaults to `false`, matching the backend's own default (active
 * entries only unless `include_inactive=true` is passed), since that's the clinically relevant
 * default for day-to-day use.
 */
export function useMedicalBackgroundEntryList(patientId: string): UseMedicalBackgroundEntryListResult {
  const [includeInactive, setIncludeInactive] = useState(false)
  const fetchPage = useCallback(
    (page: number, pageSize: number, accessToken: string) =>
      clinicalRecordsService.listMedicalBackgroundEntries(patientId, includeInactive, page, pageSize, accessToken),
    [patientId, includeInactive],
  )
  const { items, setPage, ...pagedList } = usePatientRecordPagedList(fetchPage)

  // Toggling "show deactivated entries" starts the listing back on its first page - the current
  // page number otherwise has no meaning against a list whose total size just changed.
  const handleIncludeInactiveChange = useCallback(
    (nextIncludeInactive: boolean) => {
      setIncludeInactive(nextIncludeInactive)
      setPage(FIRST_PAGE)
    },
    [setPage],
  )

  return {
    entries: items,
    includeInactive,
    setIncludeInactive: handleIncludeInactiveChange,
    setPage,
    ...pagedList,
  }
}
