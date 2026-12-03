import { z } from 'zod'
import type { useTranslation } from 'react-i18next'

type TranslateFunction = ReturnType<typeof useTranslation>['t']

/** The grant dialog needs exactly one account picked; whether it's eligible is the server's call
 * (`PATIENT_ACCESS_GRANTEE_NOT_ELIGIBLE`). */
export function grantPatientAccessFormSchema(t: TranslateFunction) {
  return z.object({
    granteeUserId: z.string().min(1, { message: t('patientAccess.grant.errors.granteeRequired') }),
  })
}

export type GrantPatientAccessFormValues = z.infer<ReturnType<typeof grantPatientAccessFormSchema>>
