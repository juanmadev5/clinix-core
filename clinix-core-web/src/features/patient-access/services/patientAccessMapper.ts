import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import { mapWireRoleToAppRole } from '../../users/services/usersMapper'
import type {
  GrantPatientAccessRequestDto,
  PagedPatientAccessGrantResponseDto,
  PatientAccessGrant,
  PatientAccessGrantListPage,
  PatientAccessGrantResponseDto,
  PatientLookupRequestDto,
  PatientLookupResponseDto,
  PatientLookupResult,
} from '../types/patientAccess.types'

export function mapDocumentIdToLookupRequest(documentId: string): PatientLookupRequestDto {
  return { document_id: documentId.trim() }
}

export function mapLookupResponseToResult(response: PatientLookupResponseDto): PatientLookupResult {
  return { patientId: response.patient_id, fullName: response.full_name }
}

export function mapGranteeToGrantRequest(granteeUserId: string): GrantPatientAccessRequestDto {
  return { grantee_user_id: granteeUserId }
}

export function mapGrantResponseToGrant(response: PatientAccessGrantResponseDto): PatientAccessGrant {
  return {
    patientId: response.patient_id,
    granteeUserId: response.grantee_user_id,
    granteeFirstName: response.grantee_first_name,
    granteeLastName: response.grantee_last_name,
    granteeRole: mapWireRoleToAppRole(response.grantee_role),
    grantedBy: response.granted_by,
    grantedAt: response.granted_at,
  }
}

export function mapGrantListResponseToPage(response: PagedPatientAccessGrantResponseDto): PatientAccessGrantListPage {
  return mapPagedResponse(response, mapGrantResponseToGrant)
}
