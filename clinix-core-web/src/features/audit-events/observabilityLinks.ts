import { Compass, LayoutDashboard } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const ALLOWED_PROTOCOLS: readonly string[] = ['http:', 'https:']

export interface ObservabilityLink {
  id: 'dashboards' | 'explore'
  /** Path under the Grafana base URL. */
  path: string
  icon: LucideIcon
}

/** Grafana's own built-in pages - this project provisions no dashboards of its own, so these are
 * the stable entry points: the dashboard browser, and Explore for ad-hoc Prometheus/Loki
 * queries. */
export const OBSERVABILITY_LINKS: readonly ObservabilityLink[] = [
  { id: 'dashboards', path: '/dashboards', icon: LayoutDashboard },
  { id: 'explore', path: '/explore', icon: Compass },
]

/**
 * The Grafana base URL from `VITE_GRAFANA_URL`, without a trailing slash - or `null` when it's
 * unset or isn't a plain http(s) URL, in which case the links aren't offered at all.
 */
export function getGrafanaBaseUrl(): string | null {
  const configuredUrl = import.meta.env.VITE_GRAFANA_URL?.trim()
  if (!configuredUrl || !URL.canParse(configuredUrl)) {
    return null
  }
  if (!ALLOWED_PROTOCOLS.includes(new URL(configuredUrl).protocol)) {
    return null
  }
  return configuredUrl.replace(/\/+$/, '')
}
