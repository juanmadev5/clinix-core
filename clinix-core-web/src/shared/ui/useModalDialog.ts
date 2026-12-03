import { useEffect, useRef } from 'react'
import type { RefObject, SyntheticEvent } from 'react'

interface UseModalDialogResult {
  dialogRef: RefObject<HTMLDialogElement | null>
  /** Goes on the `<dialog>`'s `onClose`: reports a close the browser did on its own (Esc) back to
   * the owner, so its `isOpen` state never drifts from what's on screen. */
  handleNativeClose: (event: SyntheticEvent<HTMLDialogElement>) => void
}

/**
 * Drives a native `<dialog>` as a modal from a controlled `isOpen` flag: `showModal()` gives the
 * focus trap, Esc handling and an inert background for free; on close, focus goes back to whatever
 * opened it. A `close` event that arrives while the dialog is open again (React StrictMode's
 * mount/unmount/mount in development) or after the owner already closed it is ignored.
 */
export function useModalDialog(isOpen: boolean, onClose: () => void): UseModalDialogResult {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) {
      return
    }
    let triggerElement: HTMLElement | null = null
    if (document.activeElement instanceof HTMLElement) {
      triggerElement = document.activeElement
    }
    dialog.showModal()

    return () => {
      if (dialog.open) {
        dialog.close()
      }
      triggerElement?.focus()
    }
  }, [isOpen])

  const handleNativeClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (isOpen && !event.currentTarget.open) {
      onClose()
    }
  }

  return { dialogRef, handleNativeClose }
}
