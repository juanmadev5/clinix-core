import { apiRequest } from '../../../shared/api/httpClient'
import type { PagedPatientResponseDto, PatientResponseDto } from '../types/patients.types'
import type { CreatePatientInput, Patient, PatientListPage } from '../types/patients.types'
import {
  mapCreatePatientInputToRequest,
  mapPatientListResponseToPage,
  mapPatientResponseToPatient,
} from './patientsMapper'
import type { PatientsService } from './patientsService'

const PATIENTS_PATH = '/api/v1/patients'

/**
 * Real implementation of {@link PatientsService} - calls clinix-core-server's documented
 * `PatientsController` endpoints through the shared API client, which already normalizes any
 * non-2xx response (permission denial, validation failure, conflict) into an `AppError`.
 */
export class HttpPatientsService implements PatientsService {
  async listPatients(page: number, pageSize: number, accessToken: string): Promise<PatientListPage> {
    const queryString = new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
    const response = await apiRequest<PagedPatientResponseDto>({
      method: 'GET',
      path: `${PATIENTS_PATH}?${queryString}`,
      accessToken,
    })
    return mapPatientListResponseToPage(response)
  }

  async createPatient(input: CreatePatientInput, accessToken: string): Promise<Patient> {
    const response = await apiRequest<PatientResponseDto>({
      method: 'POST',
      path: PATIENTS_PATH,
      body: mapCreatePatientInputToRequest(input),
      accessToken,
    })
    return mapPatientResponseToPatient(response)
  }
}
