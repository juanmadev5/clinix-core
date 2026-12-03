import type { components } from '../../../shared/api/generated-types'
import type { PagedResult } from '../../../shared/api/pagedResponse'

/**
 * Wire-format DTOs for `ConsultationNotesController`/`PrescriptionsController`/
 * `PatientMedicalBackgroundController`/`PatientAttachmentsController` - sourced from the generated
 * OpenAPI schema (`shared/api/generated-types.ts`), never hand-written, so they can never drift
 * from clinix-core-server's real contract.
 */
export type ConsultationNoteResponseDto = components['schemas']['ConsultationNoteResponse']
export type CreateConsultationNoteRequestDto = components['schemas']['CreateConsultationNoteRequest']
export type PagedConsultationNoteResponseDto = components['schemas']['PagedResponseOfConsultationNoteResponse']

export type PrescriptionResponseDto = components['schemas']['PrescriptionResponse']
export type CreatePrescriptionRequestDto = components['schemas']['CreatePrescriptionRequest']
export type PagedPrescriptionResponseDto = components['schemas']['PagedResponseOfPrescriptionResponse']

export type PatientMedicalBackgroundEntryResponseDto = components['schemas']['PatientMedicalBackgroundEntryResponse']
export type PatientMedicalBackgroundEntryTypeDto = components['schemas']['PatientMedicalBackgroundEntryType']
export type CreatePatientMedicalBackgroundEntryRequestDto =
  components['schemas']['CreatePatientMedicalBackgroundEntryRequest']
export type PagedPatientMedicalBackgroundEntryResponseDto =
  components['schemas']['PagedResponseOfPatientMedicalBackgroundEntryResponse']

export type PatientAttachmentResponseDto = components['schemas']['PatientAttachmentResponse']
export type PagedPatientAttachmentResponseDto = components['schemas']['PagedResponseOfPatientAttachmentResponse']
export type AttachmentDownloadUrlResponseDto = components['schemas']['AttachmentDownloadUrlResponse']

/** One free-text diagnosis/consultation note recorded against a patient - the view model every
 * consultation-notes response maps down to. Append-only on the backend: there is no update/delete
 * endpoint for this resource. */
export interface ConsultationNote {
  id: string
  patientId: string
  appointmentId: string | null
  authorId: string
  content: string
  createdAt: string
}

/** The data the "record a consultation note" form collects - this slice never wires a note to a
 * specific turno, so `appointmentId` is always sent as `null` by the mapper below. */
export interface CreateConsultationNoteInput {
  content: string
}

/** One medication prescription recorded against a patient - exactly one medication per record.
 * Append-only, same reasoning as `ConsultationNote`. */
export interface Prescription {
  id: string
  patientId: string
  appointmentId: string | null
  authorId: string
  medication: string
  dosage: string
  durationDescription: string
  createdAt: string
}

/** The data the "record a prescription" form collects - same `appointmentId` note as
 * `CreateConsultationNoteInput`. */
export interface CreatePrescriptionInput {
  medication: string
  dosage: string
  durationDescription: string
}

/** The wire enum is already lowercase and needs no casing transform, unlike
 * `appointments.types.ts`'s `AppointmentStatus` - kept as the exact same literal union. */
export type MedicalBackgroundEntryType = PatientMedicalBackgroundEntryTypeDto

/** One persistent allergy/history fact about a patient - unlike `ConsultationNote`/`Prescription`,
 * never tied to a particular consultation. Not append-only: a wrong or resolved entry is
 * deactivated (`isActive: false`), never edited or hard-deleted. */
export interface MedicalBackgroundEntry {
  id: string
  patientId: string
  type: MedicalBackgroundEntryType
  description: string
  authorId: string
  createdAt: string
  isActive: boolean
}

/** The data the "add an allergy/antecedente" form collects. */
export interface CreateMedicalBackgroundEntryInput {
  type: MedicalBackgroundEntryType
  description: string
}

/** One uploaded adjunto de estudio médico's metadata - the file content itself lives in S3, never
 * fetched through this app; see `getAttachmentDownloadUrl`. Append-only, same reasoning as
 * `ConsultationNote`/`Prescription`. */
export interface Attachment {
  id: string
  patientId: string
  authorId: string
  fileName: string
  contentType: string
  fileSizeBytes: number
  createdAt: string
}

/** A time-limited presigned S3 URL for downloading one attachment's file content directly from
 * storage - never proxied through this app. */
export interface AttachmentDownloadUrl {
  downloadUrl: string
  expiresAt: string
}

export type ConsultationNoteListPage = PagedResult<ConsultationNote>
export type PrescriptionListPage = PagedResult<Prescription>
export type MedicalBackgroundEntryListPage = PagedResult<MedicalBackgroundEntry>
export type AttachmentListPage = PagedResult<Attachment>
