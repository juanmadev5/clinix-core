import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster } from './Toaster'
import { TOAST_DURATION_MS, useToastStore } from './toastStore'

function showToast(message: string) {
  act(() => {
    useToastStore.getState().showToast(message)
  })
}

describe('Toaster', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('given a toast is raised', () => {
    it('then it appears inside the always-mounted polite live region', () => {
      // Given
      render(<Toaster />)
      const liveRegion = screen.getByRole('status')
      expect(liveRegion).toHaveAttribute('aria-live', 'polite')

      // When
      showToast('Patient registered.')

      // Then
      expect(within(liveRegion).getByText('Patient registered.')).toBeInTheDocument()
    })
  })

  describe('given a toast is showing', () => {
    describe('when its dismiss button is clicked', () => {
      it('then it disappears', async () => {
        // Given
        render(<Toaster />)
        showToast('Patient registered.')
        const user = userEvent.setup()

        // When
        await user.click(screen.getByRole('button', { name: /descartar notificación/i }))

        // Then
        expect(screen.queryByText('Patient registered.')).not.toBeInTheDocument()
      })
    })

    describe('when its display time elapses', () => {
      it('then it dismisses itself', () => {
        // Given
        vi.useFakeTimers()
        render(<Toaster />)
        showToast('Patient registered.')

        // When
        act(() => {
          vi.advanceTimersByTime(TOAST_DURATION_MS)
        })

        // Then
        expect(screen.queryByText('Patient registered.')).not.toBeInTheDocument()
      })
    })

    describe('when less than its display time has elapsed', () => {
      it('then it is still showing', () => {
        // Given
        vi.useFakeTimers()
        render(<Toaster />)
        showToast('Patient registered.')

        // When
        act(() => {
          vi.advanceTimersByTime(TOAST_DURATION_MS - 1)
        })

        // Then
        expect(screen.getByText('Patient registered.')).toBeInTheDocument()
      })
    })
  })
})
