import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui'

interface PaginationControlsProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const FIRST_PAGE = 1

/** Previous/next pagination controls for a paginated list - hidden entirely when there's only one
 * page, since there's nothing to paginate through. Shared across every feature's list screen
 * (users, specialties, ...) so the pagination markup/behavior lives in exactly one place. Sits at
 * the foot of a list's panel, separated from the rows by a top border. */
export function PaginationControls({ page, totalPages, onPageChange }: PaginationControlsProps) {
  const { t } = useTranslation()

  if (totalPages <= FIRST_PAGE) {
    return null
  }

  return (
    <nav
      aria-label={t('pagination.label')}
      className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5"
    >
      <Button size="sm" icon={ChevronLeft} onClick={() => onPageChange(page - 1)} disabled={page <= FIRST_PAGE}>
        {t('pagination.previous')}
      </Button>
      <span className="text-sm text-text-muted">{t('pagination.pageIndicator', { page, totalPages })}</span>
      <Button
        size="sm"
        trailingIcon={ChevronRight}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        {t('pagination.next')}
      </Button>
    </nav>
  )
}
