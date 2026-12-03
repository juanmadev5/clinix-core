import { Activity } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames } from './classNames'

type BrandTone = 'default' | 'inverted'

const MARK_CLASS_NAMES: Record<BrandTone, string> = {
  default: 'bg-primary text-on-accent',
  inverted: 'bg-on-accent text-primary',
}

const WORDMARK_CLASS_NAMES: Record<BrandTone, string> = {
  default: 'text-text',
  inverted: 'text-on-accent',
}

interface BrandLockupProps {
  /** `inverted` for use on a solid `primary` fill. */
  tone?: BrandTone
  /** Hides the wordmark below `sm`, leaving just the mark where horizontal space is tight. */
  isWordmarkResponsive?: boolean
}

/** The product mark + wordmark. The mark is decorative; the wordmark is the product name. */
export function BrandLockup({ tone = 'default', isWordmarkResponsive = false }: BrandLockupProps) {
  const { t } = useTranslation()

  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={joinClassNames('flex size-8 shrink-0 items-center justify-center rounded-lg', MARK_CLASS_NAMES[tone])}>
        <Activity aria-hidden="true" className="size-5" />
      </span>
      <span
        className={joinClassNames(
          'text-lg font-bold tracking-tight',
          WORDMARK_CLASS_NAMES[tone],
          isWordmarkResponsive && 'sr-only sm:not-sr-only',
        )}
      >
        {t('app.name')}
      </span>
    </span>
  )
}
