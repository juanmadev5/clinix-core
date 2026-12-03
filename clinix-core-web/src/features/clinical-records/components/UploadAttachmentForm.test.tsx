import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES } from '../clinicalRecordValidationRules'
import { UploadAttachmentForm } from './UploadAttachmentForm'

const { uploadAttachmentMock, useAuthMock } = vi.hoisted(() => ({
  uploadAttachmentMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { uploadAttachment: uploadAttachmentMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'

const UPLOADED_ATTACHMENT = {
  id: 'attachment-1',
  patientId: PATIENT_ID,
  authorId: 'author-1',
  fileName: 'lab-result.pdf',
  contentType: 'application/pdf',
  fileSizeBytes: 1024,
  createdAt: '2026-01-01T10:00:00Z',
}

describe('UploadAttachmentForm', () => {
  beforeEach(() => {
    uploadAttachmentMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  describe('given a selected file', () => {
    describe('when the form is submitted and the backend accepts the upload', () => {
      it('then it calls onUploaded with the created attachment', async () => {
        // Given
        uploadAttachmentMock.mockResolvedValue(UPLOADED_ATTACHMENT)
        const onUploaded = vi.fn()
        render(<UploadAttachmentForm patientId={PATIENT_ID} onUploaded={onUploaded} />)
        const user = userEvent.setup()
        const file = new File(['%PDF-1.4'], 'lab-result.pdf', { type: 'application/pdf' })
        await user.upload(screen.getByLabelText(/archivo/i), file)

        // When
        await user.click(screen.getByRole('button', { name: /subir/i }))

        // Then
        await vi.waitFor(() => expect(onUploaded).toHaveBeenCalledWith(UPLOADED_ATTACHMENT))
        expect(uploadAttachmentMock).toHaveBeenCalledWith(PATIENT_ID, file, 'fake-token')
      })
    })
  })

  describe('given a selected file larger than the server-side maximum size', () => {
    describe('when the form is submitted', () => {
      it('then it shows the file-too-large error and never calls the service', async () => {
        // Given
        render(<UploadAttachmentForm patientId={PATIENT_ID} onUploaded={vi.fn()} />)
        const user = userEvent.setup()
        const oversizedFile = new File(['%PDF-1.4'], 'huge-scan.pdf', { type: 'application/pdf' })
        Object.defineProperty(oversizedFile, 'size', { value: MAXIMUM_ATTACHMENT_FILE_SIZE_BYTES + 1 })
        await user.upload(screen.getByLabelText(/archivo/i), oversizedFile)

        // When
        await user.click(screen.getByRole('button', { name: /subir/i }))

        // Then
        expect(await screen.findByRole('alert')).toHaveTextContent(/supera el tamaño máximo de 10 MB/i)
        expect(uploadAttachmentMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given a selected file that is empty (0 bytes)', () => {
    describe('when the form is submitted', () => {
      it('then it shows the file-empty error and never calls the service', async () => {
        // Given
        render(<UploadAttachmentForm patientId={PATIENT_ID} onUploaded={vi.fn()} />)
        const user = userEvent.setup()
        const emptyFile = new File([], 'empty-scan.pdf', { type: 'application/pdf' })
        await user.upload(screen.getByLabelText(/archivo/i), emptyFile)

        // When
        await user.click(screen.getByRole('button', { name: /subir/i }))

        // Then
        expect(await screen.findByRole('alert')).toHaveTextContent(/el archivo seleccionado está vacío/i)
        expect(uploadAttachmentMock).not.toHaveBeenCalled()
      })
    })
  })

  describe('given no file is selected', () => {
    describe('when the form is submitted', () => {
      it('then it shows the file-required error and never calls the service', async () => {
        // Given
        render(<UploadAttachmentForm patientId={PATIENT_ID} onUploaded={vi.fn()} />)
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /subir/i }))

        // Then
        expect(await screen.findByRole('alert')).toHaveTextContent(/seleccioná un archivo/i)
        expect(uploadAttachmentMock).not.toHaveBeenCalled()
      })
    })
  })
})
