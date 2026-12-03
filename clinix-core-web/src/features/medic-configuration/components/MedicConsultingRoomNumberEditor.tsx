import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { DoorClosed, DoorOpen } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, ConfirmDialog, Field, FieldSkeleton, InlineAlert, TextInput, useShowToast } from '../../../shared/ui'
import { useMedicConsultingRoomNumber } from '../hooks/useMedicConsultingRoomNumber'
import { MEDIC_CONFIGURATION_NOT_ALLOWED_CODE, MEDIC_NOT_FOUND_CODE } from '../services/medicConfigurationErrorCodes'
import { consultingRoomNumberFormSchema } from './consultingRoomNumberFormSchema'
import type { ConsultingRoomNumberFormValues } from './consultingRoomNumberFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface MedicConsultingRoomNumberEditorProps {
  medicId: string
}

function getSaveErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === MEDIC_CONFIGURATION_NOT_ALLOWED_CODE) {
    return t('medicConfiguration.consultingRoom.errors.notAllowed')
  }
  if (error.code === MEDIC_NOT_FOUND_CODE) {
    return t('medicConfiguration.consultingRoom.errors.medicNotFound')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('medicConfiguration.consultingRoom.errors.notPositiveInteger')
  }
  return t('medicConfiguration.consultingRoom.errors.generic')
}

/**
 * The médico's consulting room number: what's assigned now, a field to assign/change it, and a
 * confirmed "clear" action. Only a médico with a number can be assigned to a waiting-room corridor,
 * so clearing it asks first.
 */
export function MedicConsultingRoomNumberEditor({ medicId }: MedicConsultingRoomNumberEditorProps) {
  const { t } = useTranslation()
  const showToast = useShowToast()
  const { consultingRoomNumber, isLoading, loadError, saveConsultingRoomNumber, isSaving, saveError } =
    useMedicConsultingRoomNumber(medicId)
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false)
  const schema = useMemo(() => consultingRoomNumberFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ConsultingRoomNumberFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { consultingRoomNumber: '' },
  })

  useEffect(() => {
    reset({ consultingRoomNumber: consultingRoomNumber === null ? '' : String(consultingRoomNumber) })
  }, [consultingRoomNumber, reset])

  const onSubmit = async (values: ConsultingRoomNumberFormValues) => {
    const nextNumber = Number(values.consultingRoomNumber)
    if (await saveConsultingRoomNumber(nextNumber)) {
      showToast(t('medicConfiguration.consultingRoom.saved', { number: nextNumber }))
    }
  }

  const handleConfirmClear = async () => {
    const didClear = await saveConsultingRoomNumber(null)
    setIsClearConfirmOpen(false)
    if (didClear) {
      showToast(t('medicConfiguration.consultingRoom.cleared'))
    }
  }

  if (isLoading) {
    return <FieldSkeleton label={t('medicConfiguration.consultingRoom.loading')} />
  }

  if (loadError) {
    return <InlineAlert>{t('medicConfiguration.consultingRoom.errors.loadFailed')}</InlineAlert>
  }

  const saveErrorMessage = getSaveErrorMessage(saveError, t)
  const hasNumber = consultingRoomNumber !== null
  const CurrentIcon = hasNumber ? DoorOpen : DoorClosed

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
          <CurrentIcon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-muted">{t('medicConfiguration.consultingRoom.currentLabel')}</p>
          {hasNumber && (
            <p className="text-lg font-semibold text-text tabular-nums">
              {t('medicConfiguration.consultingRoom.currentValue', { number: consultingRoomNumber })}
            </p>
          )}
          {!hasNumber && <p className="text-sm font-medium text-text">{t('medicConfiguration.consultingRoom.unassigned')}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Field
          label={t('medicConfiguration.consultingRoom.numberLabel')}
          error={errors.consultingRoomNumber?.message}
          className="sm:w-48"
        >
          <TextInput type="number" inputMode="numeric" min={1} className="tabular-nums" {...register('consultingRoomNumber')} />
        </Field>
        <div className="flex flex-col-reverse gap-2 *:w-full sm:mt-6.5 sm:flex-row sm:*:w-auto">
          {hasNumber && (
            <Button variant="dangerGhost" onClick={() => setIsClearConfirmOpen(true)} disabled={isSaving}>
              {t('medicConfiguration.consultingRoom.clear')}
            </Button>
          )}
          <Button type="submit" variant="primary" isLoading={isSaving} loadingLabel={t('medicConfiguration.consultingRoom.saving')}>
            {t('medicConfiguration.consultingRoom.save')}
          </Button>
        </div>
      </form>

      {saveErrorMessage && <InlineAlert>{saveErrorMessage}</InlineAlert>}

      <ConfirmDialog
        isOpen={isClearConfirmOpen}
        onClose={() => setIsClearConfirmOpen(false)}
        onConfirm={() => void handleConfirmClear()}
        title={t('medicConfiguration.consultingRoom.clearConfirm.title')}
        description={t('medicConfiguration.consultingRoom.clearConfirm.description')}
        confirmLabel={t('medicConfiguration.consultingRoom.clearConfirm.confirm')}
        isConfirming={isSaving}
        confirmingLabel={t('medicConfiguration.consultingRoom.saving')}
      />
    </div>
  )
}
