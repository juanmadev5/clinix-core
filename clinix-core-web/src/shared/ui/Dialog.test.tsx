import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog'

const OPEN_BUTTON_LABEL = 'Open dialog'
const DIALOG_TITLE = 'Register a patient'

function DialogHarness({ onClose }: { onClose?: () => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const handleClose = () => {
    setIsOpen(false)
    onClose?.()
  }

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        {OPEN_BUTTON_LABEL}
      </button>
      <Dialog isOpen={isOpen} onClose={handleClose} title={DIALOG_TITLE} description="All fields are required.">
        <input aria-label="Full name" />
      </Dialog>
    </>
  )
}

describe('Dialog', () => {
  describe('given it is closed', () => {
    it('then it renders none of its content', () => {
      // When
      render(<DialogHarness />)

      // Then
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
    })
  })

  describe('given it is opened', () => {
    it('then it shows its content, named and described by its title and description', async () => {
      // Given
      render(<DialogHarness />)
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('button', { name: OPEN_BUTTON_LABEL }))

      // Then
      const dialog = screen.getByRole('dialog', { name: DIALOG_TITLE })
      expect(dialog).toHaveAccessibleDescription('All fields are required.')
      expect(within(dialog).getByLabelText('Full name')).toBeInTheDocument()
    })
  })

  describe('given it is open', () => {
    describe('when its close button is clicked', () => {
      it('then it reports the close, unmounts its content and returns focus to the trigger', async () => {
        // Given
        const onClose = vi.fn()
        render(<DialogHarness onClose={onClose} />)
        const user = userEvent.setup()
        const trigger = screen.getByRole('button', { name: OPEN_BUTTON_LABEL })
        await user.click(trigger)

        // When
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cerrar/i }))

        // Then
        expect(onClose).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
      })
    })

    describe('when the browser closes it on its own (e.g. Escape)', () => {
      it('then it reports the close so the owner state stays in sync', async () => {
        // Given
        const onClose = vi.fn()
        render(<DialogHarness onClose={onClose} />)
        const user = userEvent.setup()
        await user.click(screen.getByRole('button', { name: OPEN_BUTTON_LABEL }))
        const dialog = screen.getByRole('dialog') as HTMLDialogElement

        // When
        dialog.close()

        // Then
        await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
        expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
      })
    })
  })
})
