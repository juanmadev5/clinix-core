import { apiRequest } from '../../../shared/api/httpClient'
import type {
  PagedPatientAccessGrantResponseDto,
  PatientAccessGrant,
  PatientAccessGrantListPage,
  PatientAccessGrantResponseDto,
  PatientLookupResponseDto,
  PatientLookupResult,
} from '../types/patientAccess.types'
import {
  mapDocumentIdToLookupRequest,
  mapGranteeToGrantRequest,
  mapGrantListResponseToPage,
  mapGrantResponseToGrant,
  mapLookupResponseToResult,
} from './patientAccessMapper'
import type { PatientAccessService } from './patientAccessService'

const PATIENT_LOOKUP_PATH = '/api/v1/patients/lookup'

function buildGrantsPath(patientId: string): string {
  return `/api/v1/patients/${encodeURIComponent(patientId)}/access-grants`
}

function buildGrantPath(patientId: string, granteeUserId: string): string {
  return `${buildGrantsPath(patientId)}/${encodeURIComponent(granteeUserId)}`
}

/**
 * Real implementation of {@link PatientAccessService} - calls clinix-core-server's documented
 * lookup/access-grant endpoints through the shared API client, which already normalizes any
 * non-2xx response (not found, not eligible, not allowed in this mode, rate limit) into an
 * `AppError`.
 */
export class HttpPatientAccessService implements PatientAccessService {
  async lookupPatient(documentId: string, accessToken: string): Promise<PatientLookupResult> {
    const response = await apiRequest<PatientLookupResponseDto>({
      method: 'POST',
      path: PATIENT_LOOKUP_PATH,
      body: mapDocumentIdToLookupRequest(documentId),
      accessToken,
    })
    return mapLookupResponseToResult(response)
  }

  async listGrants(
    patientId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<PatientAccessGrantListPage> {
    const queryString = new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
    const response = await apiRequest<PagedPatientAccessGrantResponseDto>({
      method: 'GET',
      path: `${buildGrantsPath(patientId)}?${queryString}`,
      accessToken,
    })
    return mapGrantListResponseToPage(response)
  }

  async grantAccess(patientId: string, granteeUserId: string, accessToken: string): Promise<PatientAccessGrant> {
    const response = await apiRequest<PatientAccessGrantResponseDto>({
      method: 'POST',
      path: buildGrantsPath(patientId),
      body: mapGranteeToGrantRequest(granteeUserId),
      accessToken,
    })
    return mapGrantResponseToGrant(response)
  }

  async revokeAccess(patientId: string, granteeUserId: string, accessToken: string): Promise<void> {
    await apiRequest<void>({
      method: 'DELETE',
      path: buildGrantPath(patientId, granteeUserId),
      accessToken,
    })
  }
}
