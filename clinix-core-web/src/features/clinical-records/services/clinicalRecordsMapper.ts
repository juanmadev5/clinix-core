import { toOpenApiInteger } from '../../../shared/api/openApiInteger'
import { mapPagedResponse } from '../../../shared/api/pagedResponse'
import type {
  Attachment,
  AttachmentDownloadUrl,
  AttachmentDownloadUrlResponseDto,
  AttachmentListPage,
  ConsultationNote,
  ConsultationNoteListPage,
  ConsultationNoteResponseDto,
  CreateConsultationNoteInput,
  CreateConsultationNoteRequestDto,
  CreateMedicalBackgroundEntryInput,
  CreatePatientMedicalBackgroundEntryRequestDto,
  CreatePrescriptionInput,
  CreatePrescriptionRequestDto,
  MedicalBackgroundEntry,
  MedicalBackgroundEntryListPage,
  PagedConsultationNoteResponseDto,
  PagedPatientAttachmentResponseDto,
  PagedPatientMedicalBackgroundEntryResponseDto,
  PagedPrescriptionResponseDto,
  PatientAttachmentResponseDto,
  PatientMedicalBackgroundEntryResponseDto,
  Prescription,
  PrescriptionListPage,
  PrescriptionResponseDto,
} from '../types/clinicalRecords.types'

/** This slice never wires a note/prescription to a specific turno - see both input types' own
 * doc comments - so `appointment_id` is always sent as `null`, regardless of input. */
const NO_APPOINTMENT_ID = null

export function mapCreateConsultationNoteInputToRequest(
  input: CreateConsultationNoteInput,
): CreateConsultationNoteRequestDto {
  return { content: input.content, appointment_id: NO_APPOINTMENT_ID }
}

export function mapConsultationNoteResponseToConsultationNote(response: ConsultationNoteResponseDto): ConsultationNote {
  return {
    id: response.consultation_note_id,
    patientId: response.patient_id,
    appointmentId: response.appointment_id,
    authorId: response.author_id,
    content: response.content,
    createdAt: response.created_at,
  }
}

export function mapConsultationNoteListResponseToPage(response: PagedConsultationNoteResponseDto): ConsultationNoteListPage {
  return mapPagedResponse(response, mapConsultationNoteResponseToConsultationNote)
}

export function mapCreatePrescriptionInputToRequest(input: CreatePrescriptionInput): CreatePrescriptionRequestDto {
  return {
    medication: input.medication,
    dosage: input.dosage,
    duration_description: input.durationDescription,
    appointment_id: NO_APPOINTMENT_ID,
  }
}

export function mapPrescriptionResponseToPrescription(response: PrescriptionResponseDto): Prescription {
  return {
    id: response.prescription_id,
    patientId: response.patient_id,
    appointmentId: response.appointment_id,
    authorId: response.author_id,
    medication: response.medication,
    dosage: response.dosage,
    durationDescription: response.duration_description,
    createdAt: response.created_at,
  }
}

export function mapPrescriptionListResponseToPage(response: PagedPrescriptionResponseDto): PrescriptionListPage {
  return mapPagedResponse(response, mapPrescriptionResponseToPrescription)
}

export function mapCreateMedicalBackgroundEntryInputToRequest(
  input: CreateMedicalBackgroundEntryInput,
): CreatePatientMedicalBackgroundEntryRequestDto {
  return { type: input.type, description: input.description }
}

export function mapMedicalBackgroundEntryResponseToEntry(
  response: PatientMedicalBackgroundEntryResponseDto,
): MedicalBackgroundEntry {
  return {
    id: response.entry_id,
    patientId: response.patient_id,
    type: response.type,
    description: response.description,
    authorId: response.author_id,
    createdAt: response.created_at,
    isActive: response.is_active,
  }
}

export function mapMedicalBackgroundEntryListResponseToPage(
  response: PagedPatientMedicalBackgroundEntryResponseDto,
): MedicalBackgroundEntryListPage {
  return mapPagedResponse(response, mapMedicalBackgroundEntryResponseToEntry)
}

export function mapAttachmentResponseToAttachment(response: PatientAttachmentResponseDto): Attachment {
  return {
    id: response.attachment_id,
    patientId: response.patient_id,
    authorId: response.author_id,
    fileName: response.file_name,
    contentType: response.content_type,
    fileSizeBytes: toOpenApiInteger(response.file_size_bytes),
    createdAt: response.created_at,
  }
}

export function mapAttachmentListResponseToPage(response: PagedPatientAttachmentResponseDto): AttachmentListPage {
  return mapPagedResponse(response, mapAttachmentResponseToAttachment)
}

export function mapAttachmentDownloadUrlResponseToDownloadUrl(
  response: AttachmentDownloadUrlResponseDto,
): AttachmentDownloadUrl {
  return { downloadUrl: response.download_url, expiresAt: response.expires_at }
}
