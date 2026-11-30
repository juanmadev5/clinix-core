import { useTranslation } from 'react-i18next'

interface PaginationControlsProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const FIRST_PAGE = 1

/** Previous/next pagination controls for a paginated list - hidden entirely when there's only one
 * page, since there's nothing to paginate through. Shared across every feature's list screen
 * (users, specialties, ...) so the pagination markup/behavior lives in exactly one place. */
export function PaginationControls({ page, totalPages, onPageChange }: PaginationControlsProps) {
  const { t } = useTranslation()

  if (totalPages <= FIRST_PAGE) {
    return null
  }

  const buttonClassName =
    'rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60'

  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= FIRST_PAGE}
        className={buttonClassName}
      >
        {t('pagination.previous')}
      </button>
      <span className="text-sm text-text-muted">{t('pagination.pageIndicator', { page, totalPages })}</span>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={buttonClassName}
      >
        {t('pagination.next')}
      </button>
    </div>
  )
}
