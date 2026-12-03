import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `PatientsController` - sourced from the generated OpenAPI schema
 * (`shared/api/generated-types.ts`), never hand-written, so they can never drift from
 * clinix-core-server's real contract.
 */
export type CreatePatientRequestDto = components['schemas']['CreatePatientRequest']
export type PatientResponseDto = components['schemas']['PatientResponse']
export type PagedPatientResponseDto = components['schemas']['PagedResponseOfPatientResponse']

/** A registered patient's basic identification - name/document id/date of birth/phone only, not
 * historia clínica (that's a separate, later feature). The view model every patients-feature
 * response maps down to. */
export interface Patient {
  id: string
  fullName: string
  documentId: string
  /** `YYYY-MM-DD` - matches both the wire format and a native `<input type="date">` value, so no
   * conversion is needed at either boundary. */
  dateOfBirth: string
  phone: string | null
}

/** The data the "register patient" form collects - camelCase view model, mapped to
 * `CreatePatientRequestDto` at the service boundary. `phone` is always a string here (possibly
 * empty, since it's an optional text input) - the mapper turns an empty value into `null` for the
 * wire request. */
export interface CreatePatientInput {
  fullName: string
  documentId: string
  dateOfBirth: string
  phone: string
}

/** The patient listing's optional filter - `search` keeps only patients whose full name or
 * document id contains it (case-insensitive, server-side); blank means no filter. */
export interface PatientListFilter {
  search?: string
}

/** One page of the patient listing - the view model `usePatientList` exposes. */
export type PatientListPage = PagedResult<Patient>
