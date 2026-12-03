import { ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { joinClassNames, Panel } from '../../../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../../../shared/ui/interactionStyles'
import { getGrafanaBaseUrl, OBSERVABILITY_LINKS } from '../observabilityLinks'

/** Shortcuts to Grafana, where system load, performance and technical logs live - rendered only
 * when a Grafana URL is configured for this build. */
export function ObservabilityLinksPanel() {
  const { t } = useTranslation()
  const grafanaBaseUrl = getGrafanaBaseUrl()

  if (!grafanaBaseUrl) {
    return null
  }

  return (
    <Panel title={t('auditEvents.observability.title')} description={t('auditEvents.observability.subtitle')}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {OBSERVABILITY_LINKS.map((link) => {
          const Icon = link.icon
          return (
            <li key={link.id}>
              <a
                href={`${grafanaBaseUrl}${link.path}`}
                target="_blank"
                rel="noopener noreferrer"
                className={joinClassNames(
                  'group flex h-full items-start gap-3 rounded-md border border-border p-3 transition-colors hover:border-primary hover:bg-surface-muted',
                  FOCUS_RING_CLASS_NAME,
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-primary">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-text">
                    {t(`auditEvents.observability.links.${link.id}.label`)}
                    <ExternalLink aria-hidden="true" className="size-3.5 text-text-muted" />
                    <span className="sr-only">{t('auditEvents.observability.opensInNewTab')}</span>
                  </span>
                  <span className="text-sm text-text-muted">{t(`auditEvents.observability.links.${link.id}.description`)}</span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
