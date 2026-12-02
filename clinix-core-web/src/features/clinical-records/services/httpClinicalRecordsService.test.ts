// Forces Node's own `fetch`/`FormData`/`File` globals for this file instead of jsdom's (the
// default per `vite.config.ts`) - see `shared/api/httpClient.test.ts`'s identical comment for why
// the `uploadAttachment` test below needs this.
// @vitest-environment node
import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { isAppError } from '../../../shared/errors/AppError'
import { HttpClinicalRecordsService } from './httpClinicalRecordsService'
import {
  MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE,
  PATIENT_ACCESS_DENIED_CODE,
} from './clinicalRecordErrorCodes'

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'
const PATIENTS_PATH = `${API_BASE_URL}/api/v1/patients/${PATIENT_ID}`
const ACCESS_TOKEN = 'fake-access-token'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpClinicalRecordsService', () => {
  describe('createConsultationNote', () => {
    describe('given the backend returns 201 with the created note', () => {
      it('then it resolves with the note mapped from snake_case to camelCase, sending a null appointment_id', async () => {
        // Given
        let capturedBody: unknown
        server.use(
          http.post(`${PATIENTS_PATH}/consultation-notes`, async ({ request }) => {
            capturedBody = await request.json()
            return HttpResponse.json(
              {
                consultation_note_id: 'note-1',
                patient_id: PATIENT_ID,
                appointment_id: null,
                author_id: 'author-1',
                content: 'Patient reports mild headache.',
                created_at: '2026-01-01T10:00:00Z',
              },
              { status: 201 },
            )
          }),
        )
        const service = new HttpClinicalRecordsService()

        // When
        const note = await service.createConsultationNote(
          PATIENT_ID,
          { content: 'Patient reports mild headache.' },
          ACCESS_TOKEN,
        )

        // Then
        expect(capturedBody).toEqual({ content: 'Patient reports mild headache.', appointment_id: null })
        expect(note).toEqual({
          id: 'note-1',
          patientId: PATIENT_ID,
          appointmentId: null,
          authorId: 'author-1',
          content: 'Patient reports mild headache.',
          createdAt: '2026-01-01T10:00:00Z',
        })
      })
    })

    describe('given the backend returns 403 PATIENT_ACCESS_DENIED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.post(`${PATIENTS_PATH}/consultation-notes`, () =>
            HttpResponse.json({ title: 'Forbidden.', status: 403, code: PATIENT_ACCESS_DENIED_CODE }, { status: 403 }),
          ),
        )
        const service = new HttpClinicalRecordsService()

        // When
        const result = await service
          .createConsultationNote(PATIENT_ID, { content: 'Note.' }, ACCESS_TOKEN)
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(PATIENT_ACCESS_DENIED_CODE)
        }
      })
    })
  })

  describe('listConsultationNotes', () => {
    it('then it sends page/page_size and maps the paginated response', async () => {
      // Given
      let capturedSearchParams: URLSearchParams | undefined
      server.use(
        http.get(`${PATIENTS_PATH}/consultation-notes`, ({ request }) => {
          capturedSearchParams = new URL(request.url).searchParams
          return HttpResponse.json({
            items: [
              {
                consultation_note_id: 'note-1',
                patient_id: PATIENT_ID,
                appointment_id: null,
                author_id: 'author-1',
                content: 'Note.',
                created_at: '2026-01-01T10:00:00Z',
              },
            ],
            page: 1,
            page_size: 20,
            total_count: 1,
            total_pages: 1,
          })
        }),
      )
      const service = new HttpClinicalRecordsService()

      // When
      const result = await service.listConsultationNotes(PATIENT_ID, 1, 20, ACCESS_TOKEN)

      // Then
      expect(capturedSearchParams?.get('page')).toBe('1')
      expect(capturedSearchParams?.get('page_size')).toBe('20')
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toEqual({
        id: 'note-1',
        patientId: PATIENT_ID,
        appointmentId: null,
        authorId: 'author-1',
        content: 'Note.',
        createdAt: '2026-01-01T10:00:00Z',
      })
    })
  })

  describe('createPrescription', () => {
    it('then it maps the request/response and sends a null appointment_id', async () => {
      // Given
      let capturedBody: unknown
      server.use(
        http.post(`${PATIENTS_PATH}/prescriptions`, async ({ request }) => {
          capturedBody = await request.json()
          return HttpResponse.json(
            {
              prescription_id: 'rx-1',
              patient_id: PATIENT_ID,
              appointment_id: null,
              author_id: 'author-1',
              medication: 'Amoxicillin',
              dosage: '500mg',
              duration_description: 'Every 8 hours for 7 days',
              created_at: '2026-01-01T10:00:00Z',
            },
            { status: 201 },
          )
        }),
      )
      const service = new HttpClinicalRecordsService()

      // When
      const prescription = await service.createPrescription(
        PATIENT_ID,
        { medication: 'Amoxicillin', dosage: '500mg', durationDescription: 'Every 8 hours for 7 days' },
        ACCESS_TOKEN,
      )

      // Then
      expect(capturedBody).toEqual({
        medication: 'Amoxicillin',
        dosage: '500mg',
        duration_description: 'Every 8 hours for 7 days',
        appointment_id: null,
      })
      expect(prescription).toEqual({
        id: 'rx-1',
        patientId: PATIENT_ID,
        appointmentId: null,
        authorId: 'author-1',
        medication: 'Amoxicillin',
        dosage: '500mg',
        durationDescription: 'Every 8 hours for 7 days',
        createdAt: '2026-01-01T10:00:00Z',
      })
    })
  })

  describe('listMedicalBackgroundEntries', () => {
    describe('given includeInactive is false', () => {
      it('then it sends include_inactive=false', async () => {
        // Given
        let capturedSearchParams: URLSearchParams | undefined
        server.use(
          http.get(`${PATIENTS_PATH}/medical-background`, ({ request }) => {
            capturedSearchParams = new URL(request.url).searchParams
            return HttpResponse.json({ items: [], page: 1, page_size: 20, total_count: 0, total_pages: 0 })
          }),
        )
        const service = new HttpClinicalRecordsService()

        // When
        await service.listMedicalBackgroundEntries(PATIENT_ID, false, 1, 20, ACCESS_TOKEN)

        // Then
        expect(capturedSearchParams?.get('include_inactive')).toBe('false')
      })
    })

    describe('given includeInactive is true', () => {
      it('then it maps each entry, keeping the lowercase type literal as-is', async () => {
        // Given
        server.use(
          http.get(`${PATIENTS_PATH}/medical-background`, () =>
            HttpResponse.json({
              items: [
                {
                  entry_id: 'entry-1',
                  patient_id: PATIENT_ID,
                  type: 'allergy',
                  description: 'Penicillin allergy',
                  author_id: 'author-1',
                  created_at: '2026-01-01T10:00:00Z',
                  is_active: false,
                },
              ],
              page: 1,
              page_size: 20,
              total_count: 1,
              total_pages: 1,
            }),
          ),
        )
        const service = new HttpClinicalRecordsService()

        // When
        const result = await service.listMedicalBackgroundEntries(PATIENT_ID, true, 1, 20, ACCESS_TOKEN)

        // Then
        expect(result.items[0]).toEqual({
          id: 'entry-1',
          patientId: PATIENT_ID,
          type: 'allergy',
          description: 'Penicillin allergy',
          authorId: 'author-1',
          createdAt: '2026-01-01T10:00:00Z',
          isActive: false,
        })
      })
    })
  })

  describe('deactivateMedicalBackgroundEntry', () => {
    describe('given the backend returns 409 PATIENT_MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED', () => {
      it('then it rejects with that exact AppError shape', async () => {
        // Given
        server.use(
          http.put(`${PATIENTS_PATH}/medical-background/entry-1/deactivate`, () =>
            HttpResponse.json(
              { title: 'Conflict.', status: 409, code: MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE },
              { status: 409 },
            ),
          ),
        )
        const service = new HttpClinicalRecordsService()

        // When
        const result = await service
          .deactivateMedicalBackgroundEntry(PATIENT_ID, 'entry-1', ACCESS_TOKEN)
          .catch((error: unknown) => error)

        // Then
        expect(isAppError(result)).toBe(true)
        if (isAppError(result)) {
          expect(result.code).toBe(MEDICAL_BACKGROUND_ENTRY_ALREADY_DEACTIVATED_CODE)
        }
      })
    })

    describe('given the backend returns 200 with the now-inactive entry', () => {
      it('then it resolves with the entry mapped to camelCase', async () => {
        // Given
        server.use(
          http.put(`${PATIENTS_PATH}/medical-background/entry-1/deactivate`, () =>
            HttpResponse.json({
              entry_id: 'entry-1',
              patient_id: PATIENT_ID,
              type: 'history',
              description: 'Previous surgery',
              author_id: 'author-1',
              created_at: '2026-01-01T10:00:00Z',
              is_active: false,
            }),
          ),
        )
        const service = new HttpClinicalRecordsService()

        // When
        const entry = await service.deactivateMedicalBackgroundEntry(PATIENT_ID, 'entry-1', ACCESS_TOKEN)

        // Then
        expect(entry.isActive).toBe(false)
      })
    })
  })

  describe('uploadAttachment', () => {
    it('then it sends the file as multipart/form-data under the "file" field and maps the response', async () => {
      // Given
      let receivedFileName: string | undefined
      let capturedContentType: string | null = null
      server.use(
        http.post(`${PATIENTS_PATH}/attachments`, async ({ request }) => {
          capturedContentType = request.headers.get('Content-Type')
          const body = await request.formData()
          const file = body.get('file')
          receivedFileName = file instanceof File ? file.name : undefined
          return HttpResponse.json(
            {
              attachment_id: 'attachment-1',
              patient_id: PATIENT_ID,
              author_id: 'author-1',
              file_name: 'lab-result.pdf',
              content_type: 'application/pdf',
              file_size_bytes: 1024,
              created_at: '2026-01-01T10:00:00Z',
            },
            { status: 201 },
          )
        }),
      )
      const service = new HttpClinicalRecordsService()
      const file = new File(['%PDF-1.4'], 'lab-result.pdf', { type: 'application/pdf' })

      // When
      const attachment = await service.uploadAttachment(PATIENT_ID, file, ACCESS_TOKEN)

      // Then
      expect(capturedContentType).toMatch(/^multipart\/form-data/)
      expect(receivedFileName).toBe('lab-result.pdf')
      expect(attachment).toEqual({
        id: 'attachment-1',
        patientId: PATIENT_ID,
        authorId: 'author-1',
        fileName: 'lab-result.pdf',
        contentType: 'application/pdf',
        fileSizeBytes: 1024,
        createdAt: '2026-01-01T10:00:00Z',
      })
    })

    describe('given the backend returns the file size as a numeric string', () => {
      it('then it normalizes it to a number', async () => {
        // Given
        server.use(
          http.post(`${PATIENTS_PATH}/attachments`, () =>
            HttpResponse.json(
              {
                attachment_id: 'attachment-1',
                patient_id: PATIENT_ID,
                author_id: 'author-1',
                file_name: 'lab-result.pdf',
                content_type: 'application/pdf',
                file_size_bytes: '2048',
                created_at: '2026-01-01T10:00:00Z',
              },
              { status: 201 },
            ),
          ),
        )
        const service = new HttpClinicalRecordsService()
        const file = new File(['%PDF-1.4'], 'lab-result.pdf', { type: 'application/pdf' })

        // When
        const attachment = await service.uploadAttachment(PATIENT_ID, file, ACCESS_TOKEN)

        // Then
        expect(attachment.fileSizeBytes).toBe(2048)
      })
    })
  })

  describe('given ids containing path/query delimiters (e.g. decoded out of a crafted URL)', () => {
    it('then every interpolated path segment is percent-encoded, so the request never leaves its own endpoint', async () => {
      // Given
      const craftedPatientId = '../appointments/22222222-2222-2222-2222-222222222222/complete?'
      const craftedAttachmentId = 'attachment/../../x?y'
      let capturedPathname: string | undefined
      server.use(
        http.get('*', ({ request }) => {
          capturedPathname = new URL(request.url).pathname
          return HttpResponse.json({ download_url: 'https://example.test/signed', expires_at: '2026-01-01T10:15:00Z' })
        }),
      )
      const service = new HttpClinicalRecordsService()

      // When
      await service.getAttachmentDownloadUrl(craftedPatientId, craftedAttachmentId, ACCESS_TOKEN)

      // Then
      expect(capturedPathname).toBe(
        '/api/v1/patients/..%2Fappointments%2F22222222-2222-2222-2222-222222222222%2Fcomplete%3F' +
          '/attachments/attachment%2F..%2F..%2Fx%3Fy/download-url',
      )
    })

    it('then a bare ".." id passes through encoding unchanged and still resolves as a parent segment - encoding alone is not the guard', async () => {
      // Given
      const dotDotAttachmentId = '..'
      let capturedPathname: string | undefined
      server.use(
        http.get('*', ({ request }) => {
          capturedPathname = new URL(request.url).pathname
          return HttpResponse.json({ download_url: 'https://example.test/signed', expires_at: '2026-01-01T10:15:00Z' })
        }),
      )
      const service = new HttpClinicalRecordsService()

      // When
      await service.getAttachmentDownloadUrl(PATIENT_ID, dotDotAttachmentId, ACCESS_TOKEN)

      // Then
      expect(encodeURIComponent(dotDotAttachmentId)).toBe('..')
      expect(capturedPathname).toBe(`/api/v1/patients/${PATIENT_ID}/download-url`)
    })
  })

  describe('getAttachmentDownloadUrl', () => {
    it('then it resolves with the presigned url mapped to camelCase', async () => {
      // Given
      server.use(
        http.get(`${PATIENTS_PATH}/attachments/attachment-1/download-url`, () =>
          HttpResponse.json({
            download_url: 'https://clinixcore-attachments-219733829325.s3.amazonaws.com/signed',
            expires_at: '2026-01-01T10:15:00Z',
          }),
        ),
      )
      const service = new HttpClinicalRecordsService()

      // When
      const downloadUrl = await service.getAttachmentDownloadUrl(PATIENT_ID, 'attachment-1', ACCESS_TOKEN)

      // Then
      expect(downloadUrl).toEqual({
        downloadUrl: 'https://clinixcore-attachments-219733829325.s3.amazonaws.com/signed',
        expiresAt: '2026-01-01T10:15:00Z',
      })
    })
  })
})
