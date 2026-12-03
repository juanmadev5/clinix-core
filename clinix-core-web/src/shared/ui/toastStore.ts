import { create } from 'zustand'

/** Long enough to read a one-line confirmation, short enough not to pile up. */
export const TOAST_DURATION_MS = 5000

export interface Toast {
  id: number
  message: string
}

interface ToastStoreState {
  toasts: Toast[]
  showToast: (message: string) => void
  dismissToast: (toastId: number) => void
}

let nextToastId = 0

/** Transient success feedback ("Patient registered") - errors are never toasted, they stay inline
 * next to whatever failed, where the user can act on them. */
export const useToastStore = create<ToastStoreState>((set) => ({
  toasts: [],
  showToast: (message) => {
    nextToastId += 1
    const toast: Toast = { id: nextToastId, message }
    set((state) => ({ toasts: [...state.toasts, toast] }))
  },
  dismissToast: (toastId) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== toastId) })),
}))

/** The one function a feature needs to raise a success toast. */
export function useShowToast(): (message: string) => void {
  return useToastStore((state) => state.showToast)
}
