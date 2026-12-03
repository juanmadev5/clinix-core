import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  /** A small line above the title (e.g. the section a detail screen belongs to). */
  eyebrow?: ReactNode
  /** The screen's primary action(s), right-aligned on wider screens. */
  actions?: ReactNode
}

/** The single `<h1>` of a screen, with its description and primary action. */
export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-wide text-text-muted uppercase">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-text">{title}</h1>
        {description && <div className="mt-1 max-w-2xl text-sm text-text-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
