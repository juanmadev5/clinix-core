import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { useAuth } from '../hooks/useAuth'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { createLoginFormSchema } from './loginFormSchema'
import type { LoginFormValues } from './loginFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === INVALID_CREDENTIALS_CODE) {
    return t('auth.login.errors.invalidCredentials')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('auth.login.errors.validationFailed')
  }
  return t('auth.login.errors.generic')
}

export function LoginForm() {
  const { t } = useTranslation()
  const { login, isLoggingIn, loginError } = useAuth()
  const navigate = useNavigate()
  const schema = useMemo(() => createLoginFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: LoginFormValues) => {
    const didLogIn = await login(values)
    if (didLogIn) {
      navigate(ROUTE_PATHS.home)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(loginError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-text">
          {t('auth.login.emailLabel')}
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('email')}
        />
        {errors.email && (
          <p className="text-sm text-danger" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-text">
          {t('auth.login.passwordLabel')}
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className="rounded-md border border-border bg-surface px-3 py-2 text-text focus:outline-2 focus:outline-primary"
          {...register('password')}
        />
        {errors.password && (
          <p className="text-sm text-danger" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      {topLevelErrorMessage && (
        <p className="text-sm text-danger" role="alert">
          {topLevelErrorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoggingIn}
        className="rounded-md bg-primary px-4 py-2 font-medium text-on-accent transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoggingIn ? t('auth.login.submitting') : t('auth.login.submit')}
      </button>
    </form>
  )
}
