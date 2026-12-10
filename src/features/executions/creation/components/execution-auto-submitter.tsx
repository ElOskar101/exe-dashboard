import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { getCccApiEnvironment } from '@/app.config'
import { Spinner } from '@/components/ui/spinner'
import { AuthContext } from '@/features/auth'
import {
  getExecutionLabel,
  getExecutionRequestErrorMessage,
  useCreateExecutionMutation,
  useExecutionTargetNavigation,
  useScheduleExecutionMutation,
} from '@/features/executions/shared'
import { useCccApiUrl } from '@/hooks/use-ccc-api-url'
import { useMountEffect } from '@/hooks/use-mount-effect'
import { buildExecutionPayload } from '../lib/execution-wizard-payload'
import type { ExecutionWizardPrefill } from '../lib/execution-wizard-prefill'
import { getExecutionWizardSuccessToastCopy } from '../lib/execution-wizard-success-toast'
import { getExecutionWizardValidationToastCopy } from '../lib/execution-wizard-validation-toast'
import { getExecutionWizardValidationErrors, hasErrors } from '../lib/execution-wizard-validation'
import type { ExecutionSchedulePayload } from '../model/execution-create'

const submittedPrefills = new WeakSet<ExecutionWizardPrefill>()

interface ExecutionAutoSubmitterProps {
  prefill: ExecutionWizardPrefill
  maxWorkers: number
  maxRetries: number
  onFailed: (message: string) => void
}

export function ExecutionAutoSubmitter({ prefill, maxWorkers, maxRetries, onFailed }: ExecutionAutoSubmitterProps) {
  const { t } = useTranslation('executions')
  const navigate = useNavigate()
  const { getPathWithExecutionTarget } = useExecutionTargetNavigation()
  const { token, user } = useContext(AuthContext)
  const { cccApiUrl } = useCccApiUrl()
  const createExecutionMutation = useCreateExecutionMutation()
  const scheduleExecutionMutation = useScheduleExecutionMutation()

  useMountEffect(() => {
    if (submittedPrefills.has(prefill)) {
      return
    }

    submittedPrefills.add(prefill)

    const submit = async () => {
      const createdBy = user?.fullName ?? ''
      const env = getCccApiEnvironment(cccApiUrl)
      const validationErrors = getExecutionWizardValidationErrors(prefill.draft, createdBy, t, {
        workersLimit: maxWorkers,
        retriesLimit: maxRetries,
      })
      const isDraftValid =
        !validationErrors.context.client &&
        !validationErrors.context.clinic &&
        !validationErrors.context.project &&
        !validationErrors.context.createdBy &&
        !validationErrors.patients.form &&
        validationErrors.patients.rows.every((row) => !hasErrors(row)) &&
        !hasErrors(validationErrors.bot) &&
        !hasErrors(validationErrors.config)
      const payload = buildExecutionPayload(prefill.draft, createdBy, token, env, prefill.clinicConfigData)

      if (!isDraftValid || !payload || !prefill.clinicConfigData) {
        const validationToastCopy = getExecutionWizardValidationToastCopy(validationErrors, t)

        onFailed(validationToastCopy?.description ?? t('validation.submitBlockedFallback'))
        return
      }

      try {
        if (prefill.draft.execution.scheduleMode === 'scheduled') {
          if (!('scheduledAt' in payload)) {
            onFailed(t('validation.submitBlockedFallback'))
            return
          }

          const schedulePayload = payload as ExecutionSchedulePayload
          const response = await scheduleExecutionMutation.mutateAsync(schedulePayload)
          const successToastCopy = getExecutionWizardSuccessToastCopy(
            t,
            getExecutionLabel(response.data),
            'scheduled',
            schedulePayload.scheduledAt,
          )

          toast.success(successToastCopy.title, {
            description: successToastCopy.description,
          })
          navigate(getPathWithExecutionTarget(`/execution/${response.data._id}`), { replace: true })
          return
        }

        const response = await createExecutionMutation.mutateAsync(payload)
        const successToastCopy = getExecutionWizardSuccessToastCopy(t, getExecutionLabel(response.data), 'instant')

        toast.success(successToastCopy.title, {
          description: successToastCopy.description,
        })
        navigate(getPathWithExecutionTarget(`/execution/${response.data._id}`), { replace: true })
      } catch (error) {
        onFailed(getExecutionRequestErrorMessage(error, t('submit.errorDescription')))
      }
    }

    void submit()
  })

  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-muted-foreground">
      <Spinner />
      <span>{t('prefill.submittingDescription')}</span>
    </div>
  )
}
