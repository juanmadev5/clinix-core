import type { PatientAccessGrant, PatientAccessGrantListPage, PatientLookupResult } from '../types/patientAccess.types'

/**
 * One method per `clinix-core-server` endpoint this feature needs (the admin-only patient lookup
 * and the access-grant resource). `HttpPatientAccessService` is the real `fetch`-based
 * implementation; any alternative satisfies this exact same interface, so swapping one for the
 * other is a one-line change in `services/index.ts`.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as every other
 * feature service.
 */
export interface PatientAccessService {
  /** Exact, case-insensitive match on the document id - sent in the request body, never the URL,
   * so it doesn't land in proxy logs or browser history. Rate-limited server-side. */
  lookupPatient(documentId: string, accessToken: string): Promise<PatientLookupResult>
  /** The patient's current grants, paginated. */
  listGrants(patientId: string, page: number, pageSize: number, accessToken: string): Promise<PatientAccessGrantListPage>
  /** Lets a `medic`/`special` account open the patient's historia clínica. Idempotent server-side. */
  grantAccess(patientId: string, granteeUserId: string, accessToken: string): Promise<PatientAccessGrant>
  /** Withdraws a grant. Idempotent server-side: revoking a grant that doesn't exist is a no-op. */
  revokeAccess(patientId: string, granteeUserId: string, accessToken: string): Promise<void>
}
