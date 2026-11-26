import { useTranslation } from 'react-i18next'

/** Placeholder authenticated-area landing page - the one real route behind ProtectedRoute for
 * now, until role-specific screens land. */
export function HomePage() {
  const { t } = useTranslation()

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold text-text">{t('home.placeholderTitle')}</h2>
      <p className="mt-2 text-text-muted">{t('home.placeholderMessage')}</p>
    </div>
  )
}
