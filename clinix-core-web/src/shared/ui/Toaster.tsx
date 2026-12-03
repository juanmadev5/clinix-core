import { useEffect } from 'react'
import { CircleCheck, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton } from './IconButton'
import { TOAST_DURATION_MS, useToastStore } from './toastStore'
import type { Toast } from './toastStore'

function ToastItem({ toast }: { toast: Toast }) {
  const { t } = useTranslation()
  const dismissToast = useToastStore((state) => state.dismissToast)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => dismissToast(toast.id), TOAST_DURATION_MS)
    return () => window.clearTimeout(timeoutId)
  }, [toast.id, dismissToast])

  return (
    <div className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-border bg-surface py-2 pr-2 pl-4 shadow-floating sm:w-96">
      <CircleCheck aria-hidden="true" className="mt-2.5 size-5 shrink-0 text-success" />
      <p className="flex-1 py-2.5 text-sm text-text">{toast.message}</p>
      <IconButton icon={X} label={t('common.dismissNotification')} size="sm" onClick={() => dismissToast(toast.id)} />
    </div>
  )
}

/** The app-wide toast region - always mounted (even when empty), since a live region only
 * announces content inserted into it after it already exists in the DOM. */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts)

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
