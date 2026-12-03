import type { CreatePatientInput, Patient, PatientListFilter, PatientListPage } from '../types/patients.types'

/**
 * One method per `clinix-core-server` `PatientsController` endpoint this feature needs.
 * `HttpPatientsService` is the real `fetch`-based implementation; any future alternative
 * implementation satisfies this exact same interface, so swapping one for the other is a
 * one-line change in `services/index.ts` - no hook or component changes.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as
 * `SpecialtiesService`/`UsersService`.
 */
export interface PatientsService {
  /** Lists registered patients, paginated, most recently registered first, optionally narrowed by
   * `filter.search`. Same flat role gate as creation - see `patientAccessRules.ts`. */
  listPatients(filter: PatientListFilter, page: number, pageSize: number, accessToken: string): Promise<PatientListPage>
  /** One patient's identification by id - same role gate as the listing. */
  getPatient(patientId: string, accessToken: string): Promise<Patient>
  /** Registers a new patient's basic identification. */
  createPatient(input: CreatePatientInput, accessToken: string): Promise<Patient>
}
