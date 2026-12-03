import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { AppError } from '../../../shared/errors/AppError'
import { VALIDATION_FAILED_CODE } from '../../../shared/errors/errorCodes'
import { Button, Field, FormActions, InlineAlert, TextInput } from '../../../shared/ui'
import { useCreateConsultingRoom } from '../hooks/useCreateConsultingRoom'
import {
  CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE,
  CORRIDOR_NOT_FOUND_CODE,
} from '../services/corridorErrorCodes'
import type { ConsultingRoom } from '../types/corridors.types'
import { createConsultingRoomFormSchema } from './createConsultingRoomFormSchema'
import type { CreateConsultingRoomFormValues } from './createConsultingRoomFormSchema'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

interface CreateConsultingRoomFormProps {
  corridorId: string
  onCreated: (consultingRoom: ConsultingRoom) => void
  onCancel: () => void
}

function getTopLevelErrorMessage(error: AppError | null, t: TranslateFunction): string | null {
  if (!error) {
    return null
  }
  if (error.code === CONSULTING_ROOM_NUMBER_ALREADY_REGISTERED_CODE) {
    return t('corridors.rooms.errors.numberAlreadyRegistered')
  }
  if (error.code === CORRIDOR_NOT_FOUND_CODE) {
    return t('corridors.errors.corridorNotFound')
  }
  if (error.code === VALIDATION_FAILED_CODE) {
    return t('corridors.rooms.errors.numberInvalid')
  }
  return t('corridors.rooms.errors.generic')
}

/** Registers a consulting room in a corridor - its number, unique across the whole institution. */
export function CreateConsultingRoomForm({ corridorId, onCreated, onCancel }: CreateConsultingRoomFormProps) {
  const { t } = useTranslation()
  const { createConsultingRoom, isCreating, createError } = useCreateConsultingRoom(corridorId)
  const schema = useMemo(() => createConsultingRoomFormSchema(t), [t])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateConsultingRoomFormValues>({ resolver: zodResolver(schema), defaultValues: { number: '' } })

  const onSubmit = async (values: CreateConsultingRoomFormValues) => {
    const createdRoom = await createConsultingRoom(Number(values.number))
    if (createdRoom) {
      onCreated(createdRoom)
    }
  }

  const topLevelErrorMessage = getTopLevelErrorMessage(createError, t)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <Field
        label={t('corridors.rooms.numberLabel')}
        hint={t('corridors.rooms.numberHint')}
        error={errors.number?.message}
        isRequired
      >
        <TextInput type="text" inputMode="numeric" autoComplete="off" {...register('number')} />
      </Field>

      {topLevelErrorMessage && <InlineAlert>{topLevelErrorMessage}</InlineAlert>}

      <FormActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" variant="primary" isLoading={isCreating} loadingLabel={t('corridors.rooms.submitting')}>
          {t('corridors.rooms.submit')}
        </Button>
      </FormActions>
    </form>
  )
}
