import type {
  Attachment,
  AttachmentDownloadUrl,
  AttachmentListPage,
  ConsultationNote,
  ConsultationNoteListPage,
  CreateConsultationNoteInput,
  CreateMedicalBackgroundEntryInput,
  CreatePrescriptionInput,
  MedicalBackgroundEntry,
  MedicalBackgroundEntryListPage,
  Prescription,
  PrescriptionListPage,
} from '../types/clinicalRecords.types'

/**
 * One method per `clinix-core-server` historia clínica endpoint this feature needs, across all
 * four sub-resources (`ConsultationNotesController`/`PrescriptionsController`/
 * `PatientMedicalBackgroundController`/`PatientAttachmentsController`). `HttpClinicalRecordsService`
 * is the real `fetch`-based implementation; any future alternative implementation satisfies this
 * exact same interface, so swapping one for the other is a one-line change in `services/index.ts`
 * - no hook or component changes.
 *
 * Every method takes the acting user's `accessToken` explicitly, same convention as
 * `PatientsService`/`AppointmentsService`.
 */
export interface ClinicalRecordsService {
  listConsultationNotes(
    patientId: string,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<ConsultationNoteListPage>
  createConsultationNote(
    patientId: string,
    input: CreateConsultationNoteInput,
    accessToken: string,
  ): Promise<ConsultationNote>

  listPrescriptions(patientId: string, page: number, pageSize: number, accessToken: string): Promise<PrescriptionListPage>
  createPrescription(patientId: string, input: CreatePrescriptionInput, accessToken: string): Promise<Prescription>

  /** `includeInactive` defaults to `false` server-side when omitted - see
   * `PatientMedicalBackgroundController`'s own documented default. */
  listMedicalBackgroundEntries(
    patientId: string,
    includeInactive: boolean,
    page: number,
    pageSize: number,
    accessToken: string,
  ): Promise<MedicalBackgroundEntryListPage>
  createMedicalBackgroundEntry(
    patientId: string,
    input: CreateMedicalBackgroundEntryInput,
    accessToken: string,
  ): Promise<MedicalBackgroundEntry>
  deactivateMedicalBackgroundEntry(
    patientId: string,
    entryId: string,
    accessToken: string,
  ): Promise<MedicalBackgroundEntry>

  listAttachments(patientId: string, page: number, pageSize: number, accessToken: string): Promise<AttachmentListPage>
  /** Uploads a new attachment as `multipart/form-data` - `file` is a native `File` straight from
   * an `<input type="file">`, wrapped into a `FormData` at the HTTP boundary. */
  uploadAttachment(patientId: string, file: File, accessToken: string): Promise<Attachment>
  /** Resolves a time-limited presigned S3 URL for an existing attachment - the caller opens it
   * directly (e.g. `window.open`), never fetches/proxies the file bytes itself. */
  getAttachmentDownloadUrl(patientId: string, attachmentId: string, accessToken: string): Promise<AttachmentDownloadUrl>
}
