import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/routePaths'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, InlineAlert, TextInput } from '../../../shared/ui'
import { useAuth } from '../hooks/useAuth'
import { INVALID_CREDENTIALS_CODE } from '../services/authErrorCodes'
import { createLoginFormSchema } from './loginFormSchema'
import { PasswordInput } from './PasswordInput'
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
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field label={t('auth.login.emailLabel')} error={errors.email?.message}>
        <TextInput type="email" autoComplete="email" {...register('email')} />
      </Field>

      <Field label={t('auth.login.passwordLabel')} error={errors.password?.message}>
        <PasswordInput autoComplete="current-password" {...register('password')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <Button type="submit" variant="primary" isLoading={isLoggingIn} loadingLabel={t('auth.login.submitting')}>
        {t('auth.login.submit')}
      </Button>
    </form>
  )
}
