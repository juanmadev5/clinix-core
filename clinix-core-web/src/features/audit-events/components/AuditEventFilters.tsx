import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, Field, Select, TextInput } from '../../../shared/ui'
import { AUDIT_ACTION_CATEGORIES } from '../auditActionCategories'
import type { AuditActionCategory } from '../auditActionCategories'

const ALL_CATEGORIES_VALUE = ''

/** The actor the trail is narrowed to - picked from a row, shown here so it can be removed. */
export interface AuditActorFilter {
  actorId: string
  actorLabel: string
}

interface AuditEventFiltersProps {
  category: AuditActionCategory | undefined
  /** `YYYY-MM-DDTHH:mm`, local time - a native datetime-local value. */
  from: string
  to: string
  actor: AuditActorFilter | null
  onCategoryChange: (category: AuditActionCategory | undefined) => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
  onClearActor: () => void
}

function toCategoryFilterValue(selectedValue: string): AuditActionCategory | undefined {
  if (selectedValue === ALL_CATEGORIES_VALUE) {
    return undefined
  }
  return selectedValue as AuditActionCategory
}

/** The audit trail's filter bar: action family, a date-time range, and - once picked from a row -
 * a single actor. */
export function AuditEventFilters({
  category,
  from,
  to,
  actor,
  onCategoryChange,
  onFromChange,
  onToChange,
  onClearActor,
}: AuditEventFiltersProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Field label={t('auditEvents.filters.categoryLabel')}>
          <Select
            value={category ?? ALL_CATEGORIES_VALUE}
            onChange={(event) => onCategoryChange(toCategoryFilterValue(event.target.value))}
          >
            <option value={ALL_CATEGORIES_VALUE}>{t('auditEvents.filters.allCategories')}</option>
            {AUDIT_ACTION_CATEGORIES.map((categoryOption) => (
              <option key={categoryOption} value={categoryOption}>
                {t(`auditEvents.categories.${categoryOption}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('auditEvents.filters.fromLabel')}>
          <TextInput
            type="datetime-local"
            value={from}
            max={to || undefined}
            onChange={(event) => onFromChange(event.target.value)}
          />
        </Field>
        <Field label={t('auditEvents.filters.toLabel')}>
          <TextInput
            type="datetime-local"
            value={to}
            min={from || undefined}
            onChange={(event) => onToChange(event.target.value)}
          />
        </Field>
      </div>
      {actor && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-text-muted">{t('auditEvents.filters.actorLabel')}</span>
          <span className="font-medium text-text">{actor.actorLabel}</span>
          <Button size="sm" variant="ghost" icon={X} onClick={onClearActor}>
            {t('auditEvents.filters.clearActor')}
          </Button>
        </div>
      )}
    </div>
  )
}
