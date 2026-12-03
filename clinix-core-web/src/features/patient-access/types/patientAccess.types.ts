import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'
import type { Role } from '../../auth/types/auth.types'

/**
 * Wire-format DTOs for `PatientsController`'s lookup and `PatientAccessGrantsController` - sourced
 * from the generated OpenAPI schema (`shared/api/generated-types.ts`), never hand-written.
 */
export type PatientLookupRequestDto = components['schemas']['PatientLookupRequest']
export type PatientLookupResponseDto = components['schemas']['PatientLookupResponse']
export type GrantPatientAccessRequestDto = components['schemas']['GrantPatientAccessRequest']
export type PatientAccessGrantResponseDto = components['schemas']['PatientAccessGrantResponse']
export type PagedPatientAccessGrantResponseDto = components['schemas']['PagedResponseOfPatientAccessGrantResponse']

/** What an admin's exact lookup by document id reveals about a patient - deliberately nothing
 * beyond what's needed to confirm it's the right person. */
export interface PatientLookupResult {
  patientId: string
  fullName: string
}

/** One account currently allowed to open a patient's historia clínica. */
export interface PatientAccessGrant {
  patientId: string
  granteeUserId: string
  granteeFirstName: string
  granteeLastName: string
  granteeRole: Role
  grantedBy: string
  /** ISO 8601 timestamp. */
  grantedAt: string
}

export type PatientAccessGrantListPage = PagedResult<PatientAccessGrant>
