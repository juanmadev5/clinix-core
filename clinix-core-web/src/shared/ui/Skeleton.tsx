import { joinClassNames } from './classNames'

const DEFAULT_ROW_COUNT = 5
const DEFAULT_COLUMN_COUNT = 4

function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={joinClassNames('animate-pulse rounded bg-border/20', className)} />
}

interface TableSkeletonProps {
  /** Announced to assistive tech in place of the shimmering placeholder. */
  label: string
  rowCount?: number
  columnCount?: number
}

/** Placeholder rows in the shape of the table that's loading, so the layout doesn't jump. */
export function TableSkeleton({ label, rowCount = DEFAULT_ROW_COUNT, columnCount = DEFAULT_COLUMN_COUNT }: TableSkeletonProps) {
  return (
    <div role="status" className="divide-y divide-border">
      <span className="sr-only">{label}</span>
      <div className="flex gap-6 bg-surface-muted px-4 py-3">
        {Array.from({ length: columnCount }, (_, columnIndex) => (
          <Skeleton key={columnIndex} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rowCount }, (_, rowIndex) => (
        <div key={rowIndex} className="flex gap-6 px-4 py-4">
          {Array.from({ length: columnCount }, (_, columnIndex) => (
            <Skeleton key={columnIndex} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}

interface ListSkeletonProps {
  label: string
  itemCount?: number
}

/** Placeholder entries for a list of text blocks (e.g. consultation notes). */
export function ListSkeleton({ label, itemCount = 3 }: ListSkeletonProps) {
  return (
    <div role="status" className="divide-y divide-border">
      <span className="sr-only">{label}</span>
      {Array.from({ length: itemCount }, (_, itemIndex) => (
        <div key={itemIndex} className="flex flex-col gap-2.5 px-4 py-4 sm:px-5">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  )
}

interface FieldSkeletonProps {
  label: string
}

/** Placeholder for a single form control that's waiting on its options. */
export function FieldSkeleton({ label }: FieldSkeletonProps) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-full" />
    </div>
  )
}
