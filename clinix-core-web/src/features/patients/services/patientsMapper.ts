import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
  CreatePatientInput,
  CreatePatientRequestDto,
  PagedPatientResponseDto,
  Patient,
  PatientListPage,
  PatientResponseDto,
} from '../types/patients.types'

export function mapCreatePatientInputToRequest(input: CreatePatientInput): CreatePatientRequestDto {
  const trimmedPhone = input.phone.trim()
  return {
    full_name: input.fullName,
    document_id: input.documentId,
    date_of_birth: input.dateOfBirth,
    phone: trimmedPhone.length === 0 ? null : trimmedPhone,
  }
}

export function mapPatientResponseToPatient(response: PatientResponseDto): Patient {
  return {
    id: response.patient_id,
    fullName: response.full_name,
    documentId: response.document_id,
    dateOfBirth: response.date_of_birth,
    phone: response.phone,
  }
}

export function mapPatientListResponseToPage(response: PagedPatientResponseDto): PatientListPage {
  return mapPagedResponse(response, mapPatientResponseToPatient)
}
