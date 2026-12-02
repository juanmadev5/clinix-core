import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import type { AppError } from '../../../shared/errors/AppError'
import { toAppError } from '../../../shared/errors/toAppError'

/** Performs one historia clínica write - the caller memoizes it (`useCallback`) over its own real
 * inputs (`patientId`). */
export type PatientRecordMutationRequest<TInput, TResult> = (input: TInput, accessToken: string) => Promise<TResult>

export interface PatientRecordMutation<TInput, TResult> {
  /** Resolves with the created record, or `null` when the write failed (the reason is then in
   * `mutationError`) or there's no session to act with. */
  mutate: (input: TInput) => Promise<TResult | null>
  isMutating: boolean
  mutationError: AppError | null
}

/**
 * The create/upload state every historia clínica sub-resource shares: an in-flight flag and the
 * normalized `AppError` of the last failed attempt. Each per-resource create hook is a thin wrapper
 * that only supplies its own `request` and renames the result to its own vocabulary.
 */
export function usePatientRecordMutation<TInput, TResult>(
  request: PatientRecordMutationRequest<TInput, TResult>,
): PatientRecordMutation<TInput, TResult> {
  const { accessToken } = useAuth()
  const [isMutating, setIsMutating] = useState(false)
  const [mutationError, setMutationError] = useState<AppError | null>(null)

  const mutate = useCallback(
    async (input: TInput): Promise<TResult | null> => {
      if (!accessToken) {
        return null
      }
      setIsMutating(true)
      setMutationError(null)
      try {
        return await request(input, accessToken)
      } catch (error) {
        setMutationError(toAppError(error))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [accessToken, request],
  )

  return { mutate, isMutating, mutationError }
}
