import { useTranslation } from 'react-i18next'

interface UserListPaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const FIRST_PAGE = 1

/** Previous/next pagination controls for the accounts list - hidden entirely when there's only
 * one page, since there's nothing to paginate through. */
export function UserListPagination({ page, totalPages, onPageChange }: UserListPaginationProps) {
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
        {t('users.list.pagination.previous')}
      </button>
      <span className="text-sm text-text-muted">{t('users.list.pagination.pageIndicator', { page, totalPages })}</span>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={buttonClassName}
      >
        {t('users.list.pagination.next')}
      </button>
    </div>
  )
}
