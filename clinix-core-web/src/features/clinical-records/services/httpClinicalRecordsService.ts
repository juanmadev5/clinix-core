import { apiRequest } from '../../../shared/api/httpClient'
import type {
  Attachment,
  AttachmentDownloadUrl,
  AttachmentDownloadUrlResponseDto,
  AttachmentListPage,
  ConsultationNote,
  ConsultationNoteListPage,
  ConsultationNoteResponseDto,
  CreateConsultationNoteInput,
  CreateMedicalBackgroundEntryInput,
  CreatePrescriptionInput,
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
import {
  mapAttachmentDownloadUrlResponseToDownloadUrl,
  mapAttachmentListResponseToPage,
  mapAttachmentResponseToAttachment,
  mapConsultationNoteListResponseToPage,
  mapConsultationNoteResponseToConsultationNote,
  mapCreateConsultationNoteInputToRequest,
  mapCreateMedicalBackgroundEntryInputToRequest,
  mapCreatePrescriptionInputToRequest,
  mapMedicalBackgroundEntryListResponseToPage,
  mapMedicalBackgroundEntryResponseToEntry,
  mapPrescriptionListResponseToPage,
  mapPrescriptionResponseToPrescription,
} from './clinicalRecordsMapper'
import type { ClinicalRecordsService } from './clinicalRecordsService'

const PATIENTS_PATH = '/api/v1/patients'

/** Every id interpolated into a request path goes through `encodeURIComponent`, so a value
 * carrying `/`, `?` or `#` (e.g. one decoded out of a crafted URL by the router) stays a single
 * path segment. This is defense in depth only, not the real guard: `encodeURIComponent` leaves a
 * bare `..` untouched, which a URL resolver still treats as "up one segment". The real guard is
 * `ClinicalRecordPage` rejecting any patient id that fails `isValidPatientId` (a canonical UUID)
 * before a single request is built from it. Only `patientId` comes from the URL and needs that
 * UUID gate; `entryId`/`attachmentId` are safe without it because they only ever come from the
 * server's own responses, never from the URL. */
function buildPatientPath(patientId: string): string {
  return `${PATIENTS_PATH}/${encodeURIComponent(patientId)}`
}

function buildConsultationNotesPath(patientId: string): string {
  return `${buildPatientPath(patientId)}/consultation-notes`
}

function buildPrescriptionsPath(patientId: string): string {
  return `${buildPatientPath(patientId)}/prescriptions`
}

function buildMedicalBackgroundPath(patientId: string): string {
  return `${buildPatientPath(patientId)}/medical-background`
}

function buildMedicalBackgroundDeactivatePath(patientId: string, entryId: string): string {
  return `${buildMedicalBackgroundPath(patientId)}/${encodeURIComponent(entryId)}/deactivate`
}

function buildAttachmentsPath(patientId: string): string {
  return `${buildPatientPath(patientId)}/attachments`
}

function buildAttachmentDownloadUrlPath(patientId: string, attachmentId: string): string {
  return `${buildAttachmentsPath(patientId)}/${encodeURIComponent(attachmentId)}/download-url`
}

function buildPageQueryString(page: number, pageSize: number): string {
  return new URLSearchParams({ page: String(page), page_size: String(pageSize) }).toString()
}

/**
 * Real implementation of {@link ClinicalRecordsService} - calls clinix-core-server's documented
 * historia clínica endpoints through the shared API client, which already normalizes any non-2xx
 * response (access denial, not-found, validation failure, conflict) into an `AppError`.
 */
export class HttpClinicalRecordsService implements ClinicalRecordsService {
  async listConsultationNotes(
    patientId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<ConsultationNoteListPage> {
    const response = await apiRequest<PagedConsultationNoteResponseDto>({
      method: 'GET',
      path: `${buildConsultationNotesPath(patientId)}?${buildPageQueryString(page, pageSize)}`,
      accessToken,
    })
    return mapConsultationNoteListResponseToPage(response)
  }

  async createConsultationNote(
    patientId: string,
    input: CreateConsultationNoteInput,
    accessToken: string,
  ): Promise<ConsultationNote> {
    const response = await apiRequest<ConsultationNoteResponseDto>({
      method: 'POST',
      path: buildConsultationNotesPath(patientId),
      body: mapCreateConsultationNoteInputToRequest(input),
      accessToken,
    })
    return mapConsultationNoteResponseToConsultationNote(response)
  }

  async listPrescriptions(
    patientId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<PrescriptionListPage> {
    const response = await apiRequest<PagedPrescriptionResponseDto>({
      method: 'GET',
      path: `${buildPrescriptionsPath(patientId)}?${buildPageQueryString(page, pageSize)}`,
      accessToken,
    })
    return mapPrescriptionListResponseToPage(response)
  }

  async createPrescription(
    patientId: string,
    input: CreatePrescriptionInput,
    accessToken: string,
  ): Promise<Prescription> {
    const response = await apiRequest<PrescriptionResponseDto>({
      method: 'POST',
      path: buildPrescriptionsPath(patientId),
      body: mapCreatePrescriptionInputToRequest(input),
      accessToken,
    })
    return mapPrescriptionResponseToPrescription(response)
  }

  async listMedicalBackgroundEntries(
    patientId: string,
    includeInactive: boolean,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicalBackgroundEntryListPage> {
    const queryString = new URLSearchParams({
      include_inactive: String(includeInactive),
      page: String(page),
      page_size: String(pageSize),
    }).toString()
    const response = await apiRequest<PagedPatientMedicalBackgroundEntryResponseDto>({
      method: 'GET',
      path: `${buildMedicalBackgroundPath(patientId)}?${queryString}`,
      accessToken,
    })
    return mapMedicalBackgroundEntryListResponseToPage(response)
  }

  async createMedicalBackgroundEntry(
    patientId: string,
    input: CreateMedicalBackgroundEntryInput,
    accessToken: string,
  ): Promise<MedicalBackgroundEntry> {
    const response = await apiRequest<PatientMedicalBackgroundEntryResponseDto>({
      method: 'POST',
      path: buildMedicalBackgroundPath(patientId),
      body: mapCreateMedicalBackgroundEntryInputToRequest(input),
      accessToken,
    })
    return mapMedicalBackgroundEntryResponseToEntry(response)
  }

  async deactivateMedicalBackgroundEntry(
    patientId: string,
    entryId: string,
    accessToken: string,
  ): Promise<MedicalBackgroundEntry> {
    const response = await apiRequest<PatientMedicalBackgroundEntryResponseDto>({
      method: 'PUT',
      path: buildMedicalBackgroundDeactivatePath(patientId, entryId),
      accessToken,
    })
    return mapMedicalBackgroundEntryResponseToEntry(response)
  }

  async listAttachments(patientId: string, page: number, pageSize: number, accessToken: string): Promise<AttachmentListPage> {
    const response = await apiRequest<PagedPatientAttachmentResponseDto>({
      method: 'GET',
      path: `${buildAttachmentsPath(patientId)}?${buildPageQueryString(page, pageSize)}`,
      accessToken,
    })
    return mapAttachmentListResponseToPage(response)
  }

  async uploadAttachment(patientId: string, file: File, accessToken: string): Promise<Attachment> {
    const formData = new FormData()
    formData.set('file', file)
    const response = await apiRequest<PatientAttachmentResponseDto>({
      method: 'POST',
      path: buildAttachmentsPath(patientId),
      body: formData,
      accessToken,
    })
    return mapAttachmentResponseToAttachment(response)
  }

  async getAttachmentDownloadUrl(
    patientId: string,
    attachmentId: string,
    accessToken: string,
  ): Promise<AttachmentDownloadUrl> {
    const response = await apiRequest<AttachmentDownloadUrlResponseDto>({
      method: 'GET',
      path: buildAttachmentDownloadUrlPath(patientId, attachmentId),
      accessToken,
    })
    return mapAttachmentDownloadUrlResponseToDownloadUrl(response)
  }
}
