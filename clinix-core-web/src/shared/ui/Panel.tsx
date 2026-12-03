import type { ReactNode } from 'react'
import { joinClassNames } from './classNames'

interface PanelProps {
  title?: string
  description?: string
  /** Controls on the right of the header (e.g. the panel's create action). */
  actions?: ReactNode
  /** A tinted strip under the header for filters. */
  toolbar?: ReactNode
  /** Drops the body padding, for a table or list that runs edge to edge. */
  isFlush?: boolean
  className?: string
  children: ReactNode
}

/** A flat, bordered grouping on the page surface - structure through a 1px border, not a shadow;
 * elevation is reserved for things that float. */
export function Panel({ title, description, actions, toolbar, isFlush = false, className, children }: PanelProps) {
  const hasHeader = Boolean(title || actions)

  return (
    <section className={joinClassNames('overflow-hidden rounded-lg border border-border bg-surface', className)}>
      {hasHeader && (
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold text-text">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {toolbar && <div className="border-b border-border bg-surface-muted px-4 py-3 sm:px-5">{toolbar}</div>}
      {isFlush && children}
      {!isFlush && <PanelBody>{children}</PanelBody>}
    </section>
  )
}

/** The standard panel padding - for padded content (e.g. an error message) inside a flush panel. */
export function PanelBody({ children }: { children: ReactNode }) {
  return <div className="p-4 sm:p-5">{children}</div>
}
