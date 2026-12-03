import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { withTranslation } from 'react-i18next'
import type { WithTranslation } from 'react-i18next'
import { logger } from '../lib/logger'

interface ErrorBoundaryProps extends WithTranslation {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * Top-level render-time error boundary - the one class component in this codebase, since React
 * has no hook equivalent for catching render/lifecycle errors. Only render-time errors reach
 * here; errors from event handlers or async code are handled at their own source (the service
 * layer, a local try/catch) instead.
 */
class ErrorBoundaryBase extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    logger.error('Uncaught render error', error, errorInfo.componentStack)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      const { t } = this.props
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-danger-subtle text-danger">
            <TriangleAlert aria-hidden="true" className="size-6" />
          </span>
          <div className="flex max-w-md flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-text">{t('errors.boundary.title')}</h1>
            <p className="text-text-muted">{t('errors.boundary.message')}</p>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export const ErrorBoundary = withTranslation()(ErrorBoundaryBase)
