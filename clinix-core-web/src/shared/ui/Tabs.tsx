import type { KeyboardEvent, ReactNode } from 'react'
import { joinClassNames } from './classNames'

export interface TabItem<TValue extends string> {
  value: TValue
  label: string
}

interface TabsProps<TValue extends string> {
  /** Accessible name of the tablist. */
  label: string
  /** Prefix for the tab/panel element ids - unique per page. */
  idPrefix: string
  items: readonly TabItem<TValue>[]
  activeValue: TValue
  onActiveValueChange: (value: TValue) => void
  /** The active tab's panel content - only the active panel is ever mounted. */
  children: ReactNode
}

const ACTIVE_TAB_CLASS_NAME = 'border-primary text-primary'
const INACTIVE_TAB_CLASS_NAME = 'border-transparent text-text-muted hover:border-border hover:text-text'

/** Maps a navigation key to the index it moves focus to, wrapping at both ends; `null` for any other key. */
function getTargetTabIndex(key: string, currentIndex: number, tabCount: number): number | null {
  if (key === 'ArrowRight') {
    return (currentIndex + 1) % tabCount
  }
  if (key === 'ArrowLeft') {
    return (currentIndex - 1 + tabCount) % tabCount
  }
  if (key === 'Home') {
    return 0
  }
  if (key === 'End') {
    return tabCount - 1
  }
  return null
}

function getTabClassName(isActive: boolean): string {
  if (isActive) {
    return ACTIVE_TAB_CLASS_NAME
  }
  return INACTIVE_TAB_CLASS_NAME
}

/**
 * WAI-ARIA tabs with manual activation: arrow keys/Home/End move focus along the tablist (roving
 * `tabIndex`, so Tab itself jumps straight to the panel), Enter/Space selects. Manual rather than
 * selection-follows-focus because each panel loads data when it mounts - arrowing past a tab
 * shouldn't fire its requests.
 */
export function Tabs<TValue extends string>({
  label,
  idPrefix,
  items,
  activeValue,
  onActiveValueChange,
  children,
}: TabsProps<TValue>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const targetIndex = getTargetTabIndex(event.key, currentIndex, items.length)
    if (targetIndex === null) {
      return
    }
    event.preventDefault()
    const tabElements = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabElements?.[targetIndex]?.focus()
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-border">
        {items.map((item, itemIndex) => {
          const isActive = item.value === activeValue
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${item.value}`}
              aria-selected={isActive}
              aria-controls={isActive ? `${idPrefix}-panel-${item.value}` : undefined}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onActiveValueChange(item.value)}
              onKeyDown={(event) => handleKeyDown(event, itemIndex)}
              className={joinClassNames(
                '-mb-px inline-flex h-11 shrink-0 items-center rounded-t-md border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                getTabClassName(isActive),
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
      <div
        role="tabpanel"
        id={`${idPrefix}-panel-${activeValue}`}
        aria-labelledby={`${idPrefix}-tab-${activeValue}`}
        tabIndex={0}
        className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        {children}
      </div>
    </div>
  )
}
