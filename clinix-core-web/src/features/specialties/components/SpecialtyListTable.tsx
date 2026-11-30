import { useTranslation } from 'react-i18next'
import type { Specialty } from '../types/specialties.types'

interface SpecialtyListTableProps {
  specialties: Specialty[]
  isLoading: boolean
}

/** The institution's specialty list - a flat-bordered table, per the "no SaaS card kit, flat
 * borders for tables" visual-design convention. Wrapped in `overflow-x-auto` so it stays usable
 * at narrow viewports, per the responsive-design convention. */
export function SpecialtyListTable({ specialties, isLoading }: SpecialtyListTableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <p className="text-sm text-text-muted">{t('specialties.list.loading')}</p>
  }

  if (specialties.length === 0) {
    return <p className="text-sm text-text-muted">{t('specialties.list.empty')}</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-background text-text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t('specialties.list.columns.name')}
            </th>
          </tr>
        </thead>
        <tbody>
          {specialties.map((specialty) => (
            <tr key={specialty.id} className="border-t border-border">
              <td className="whitespace-nowrap px-3 py-2 text-text">{specialty.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
