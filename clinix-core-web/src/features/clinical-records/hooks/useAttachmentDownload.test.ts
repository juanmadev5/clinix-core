import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE,
  ATTACHMENT_DOWNLOAD_URL_REJECTED_CODE,
  ATTACHMENT_NOT_FOUND_CODE,
} from '../services/clinicalRecordErrorCodes'
import { useAttachmentDownload } from './useAttachmentDownload'

const { getAttachmentDownloadUrlMock, useAuthMock } = vi.hoisted(() => ({
  getAttachmentDownloadUrlMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../services', () => ({
  clinicalRecordsService: { getAttachmentDownloadUrl: getAttachmentDownloadUrlMock },
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: useAuthMock,
}))

const PATIENT_ID = '11111111-1111-1111-1111-111111111111'
const DOWNLOAD_URL = 'https://clinixcore-attachments-219733829325.s3.amazonaws.com/signed'

interface FakeDownloadWindow {
  opener: unknown
  location: { href: string }
  close: ReturnType<typeof vi.fn>
}

function createFakeDownloadWindow(): FakeDownloadWindow {
  return { opener: {}, location: { href: '' }, close: vi.fn() }
}

describe('useAttachmentDownload', () => {
  beforeEach(() => {
    getAttachmentDownloadUrlMock.mockReset()
    useAuthMock.mockReset()
    useAuthMock.mockReturnValue({ accessToken: 'fake-token' })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('given the browser opens the download tab and the backend resolves the URL', () => {
    it('then it opens a blank tab synchronously, severs its opener, and navigates it to the URL', async () => {
      // Given
      const fakeWindow = createFakeDownloadWindow()
      const openSpy = vi.spyOn(window, 'open').mockReturnValue(fakeWindow as unknown as Window)
      getAttachmentDownloadUrlMock.mockResolvedValue({ downloadUrl: DOWNLOAD_URL, expiresAt: '2026-01-01T10:15:00Z' })
      const { result } = renderHook(() => useAttachmentDownload(PATIENT_ID))

      // When
      await act(async () => {
        await result.current.downloadAttachment('attachment-1')
      })

      // Then
      expect(openSpy).toHaveBeenCalledWith('', '_blank')
      expect(fakeWindow.opener).toBeNull()
      expect(fakeWindow.location.href).toBe(DOWNLOAD_URL)
      expect(fakeWindow.close).not.toHaveBeenCalled()
      expect(result.current.downloadError).toBeNull()
      expect(result.current.resolvingAttachmentId).toBeNull()
    })
  })

  describe.each([
    ['a javascript: URL', 'javascript:alert(document.cookie)'],
    ['a plain http: URL', 'http://clinixcore-attachments-219733829325.s3.amazonaws.com/signed'],
    ['an unparseable URL', 'not a url'],
  ])('given the backend resolves %s instead of an https URL', (_description, unsafeDownloadUrl) => {
    it('then it closes the blank tab without navigating it and surfaces the URL-rejected error', async () => {
      // Given
      const fakeWindow = createFakeDownloadWindow()
      vi.spyOn(window, 'open').mockReturnValue(fakeWindow as unknown as Window)
      getAttachmentDownloadUrlMock.mockResolvedValue({ downloadUrl: unsafeDownloadUrl, expiresAt: '2026-01-01T10:15:00Z' })
      const { result } = renderHook(() => useAttachmentDownload(PATIENT_ID))

      // When
      await act(async () => {
        await result.current.downloadAttachment('attachment-1')
      })

      // Then
      expect(fakeWindow.location.href).toBe('')
      expect(fakeWindow.close).toHaveBeenCalled()
      expect(result.current.downloadError?.code).toBe(ATTACHMENT_DOWNLOAD_URL_REJECTED_CODE)
      expect(result.current.resolvingAttachmentId).toBeNull()
    })
  })

  describe('given the backend rejects the download-url call', () => {
    it('then it closes the blank tab and surfaces that exact AppError', async () => {
      // Given
      const fakeWindow = createFakeDownloadWindow()
      vi.spyOn(window, 'open').mockReturnValue(fakeWindow as unknown as Window)
      getAttachmentDownloadUrlMock.mockRejectedValue({
        code: ATTACHMENT_NOT_FOUND_CODE,
        message: 'Not found.',
        status: 404,
      })
      const { result } = renderHook(() => useAttachmentDownload(PATIENT_ID))

      // When
      await act(async () => {
        await result.current.downloadAttachment('attachment-1')
      })

      // Then
      expect(fakeWindow.close).toHaveBeenCalled()
      expect(result.current.downloadError?.code).toBe(ATTACHMENT_NOT_FOUND_CODE)
    })
  })

  describe('given the browser blocks the download tab (window.open returns null)', () => {
    it('then it surfaces the popup-blocked error code and never calls the backend', async () => {
      // Given
      vi.spyOn(window, 'open').mockReturnValue(null)
      const { result } = renderHook(() => useAttachmentDownload(PATIENT_ID))

      // When
      await act(async () => {
        await result.current.downloadAttachment('attachment-1')
      })

      // Then
      expect(result.current.downloadError?.code).toBe(ATTACHMENT_DOWNLOAD_POPUP_BLOCKED_CODE)
      expect(getAttachmentDownloadUrlMock).not.toHaveBeenCalled()
    })
  })
})
