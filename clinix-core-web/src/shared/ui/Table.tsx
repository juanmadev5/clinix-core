import type { ComponentPropsWithRef, ReactNode } from 'react'
import { joinClassNames } from './classNames'
import { TableLayoutContext, useIsTableStackedOnMobile } from './tableLayoutContext'

interface TableProps {
  /** Below `sm`, turns each row into a stacked card of label/value pairs instead of a horizontally
   * scrolling table - for the key lists people use on a phone. Every `TD` then needs a `label`.
   * The explicit table roles keep the semantics browsers drop once a table stops being
   * `display: table`. */
  isStackedOnMobile?: boolean
  children: ReactNode
}

export function Table({ isStackedOnMobile = false, children }: TableProps) {
  return (
    <TableLayoutContext value={isStackedOnMobile}>
      <div className="overflow-x-auto">
        <table
          role={isStackedOnMobile ? 'table' : undefined}
          className={joinClassNames('w-full border-collapse text-left text-sm', isStackedOnMobile && 'block sm:table')}
        >
          {children}
        </table>
      </div>
    </TableLayoutContext>
  )
}

export function THead({ children }: { children: ReactNode }) {
  const isStacked = useIsTableStackedOnMobile()

  return (
    <thead
      role={isStacked ? 'rowgroup' : undefined}
      className={joinClassNames('border-b border-border bg-surface-muted', isStacked && 'hidden sm:table-header-group')}
    >
      {children}
    </thead>
  )
}

export function TBody({ children }: { children: ReactNode }) {
  const isStacked = useIsTableStackedOnMobile()

  return (
    <tbody
      role={isStacked ? 'rowgroup' : undefined}
      className={joinClassNames('divide-y divide-border', isStacked && 'block sm:table-row-group')}
    >
      {children}
    </tbody>
  )
}

interface TRProps extends Omit<ComponentPropsWithRef<'tr'>, 'className'> {
  isSelected?: boolean
}

export function TR({ isSelected = false, onClick, children, ...rowProps }: TRProps) {
  const isStacked = useIsTableStackedOnMobile()

  return (
    <tr
      role={isStacked ? 'row' : undefined}
      onClick={onClick}
      className={joinClassNames(
        'transition-colors',
        isSelected && 'bg-primary-subtle',
        !isSelected && 'hover:bg-surface-muted',
        onClick && 'cursor-pointer',
        isStacked && 'grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 sm:table-row sm:p-0',
      )}
      {...rowProps}
    >
      {children}
    </tr>
  )
}

interface THProps {
  /** Visually hidden header, for a column whose content explains itself (e.g. row actions). */
  isLabelHidden?: boolean
  align?: 'start' | 'end'
  children: ReactNode
}

export function TH({ isLabelHidden = false, align = 'start', children }: THProps) {
  const isStacked = useIsTableStackedOnMobile()

  return (
    <th
      scope="col"
      role={isStacked ? 'columnheader' : undefined}
      className={joinClassNames(
        'px-4 py-2.5 text-xs font-semibold tracking-wide whitespace-nowrap text-text-muted uppercase',
        align === 'end' && 'text-right',
      )}
    >
      <span className={joinClassNames(isLabelHidden && 'sr-only')}>{children}</span>
    </th>
  )
}

interface TDProps {
  /** The column's name, shown above the value in the stacked mobile layout only. */
  label?: string
  /** Lets long free text wrap instead of keeping the cell on one line. */
  isWrapping?: boolean
  /** Spans both columns of the stacked mobile card (e.g. row actions). */
  isFullWidthOnMobile?: boolean
  align?: 'start' | 'end'
  className?: string
  children: ReactNode
}

export function TD({ label, isWrapping = false, isFullWidthOnMobile = false, align = 'start', className, children }: TDProps) {
  const isStacked = useIsTableStackedOnMobile()

  if (!isStacked) {
    return (
      <td
        className={joinClassNames(
          'px-4 py-3 align-middle text-text',
          !isWrapping && 'whitespace-nowrap',
          align === 'end' && 'text-right',
          className,
        )}
      >
        {children}
      </td>
    )
  }

  return (
    <td
      role="cell"
      className={joinClassNames(
        'flex min-w-0 flex-col gap-0.5 break-words text-text sm:table-cell sm:px-4 sm:py-3 sm:align-middle',
        !isWrapping && 'sm:whitespace-nowrap',
        isFullWidthOnMobile && 'col-span-2',
        align === 'end' && 'sm:text-right',
        className,
      )}
    >
      {label && <span className="text-xs font-medium text-text-muted sm:hidden">{label}</span>}
      {children}
    </td>
  )
}
