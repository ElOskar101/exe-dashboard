import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IconAlertCircle } from '@tabler/icons-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { ExecutionAutoSubmitter } from '../components/execution-auto-submitter'
import { ExecutionSubmitErrorAlert } from '../components/execution-submit-error-alert'
import { GenerateContextDialog } from '../components/generate-context-dialog'
import ExecutionWizard from '../components/execution-wizard'
import { useExecutionWizardPrefill } from '../hooks/use-execution-wizard-prefill'
import { useExecutionAppLimits } from '../lib/execution-app-limits'
import type { ExecutionWizardPrefill } from '../lib/execution-wizard-prefill'
import { getExecutionWizardPrefillParams } from '../lib/execution-wizard-prefill-params'

interface AutoSubmitFailure {
  prefill: ExecutionWizardPrefill
  message: string
}

export default function ExecutionCreatePage() {
  const { t } = useTranslation('executions')
  const [searchParams] = useSearchParams()
  const prefillParams = getExecutionWizardPrefillParams(searchParams)
  const prefillQuery = useExecutionWizardPrefill(prefillParams)
  const appLimits = useExecutionAppLimits()
  const [autoSubmitFailure, setAutoSubmitFailure] = useState<AutoSubmitFailure | null>(null)
  const isWaitingForAutoExecuteLimits = Boolean(prefillParams?.execute) && !prefillQuery.isError && appLimits.isLoading
  const isPrefillLoading = prefillParams !== null && (prefillQuery.isPending || isWaitingForAutoExecuteLimits)
  const autoSubmitError =
    autoSubmitFailure && autoSubmitFailure.prefill === prefillQuery.data ? autoSubmitFailure.message : null
  const autoSubmitPrefill =
    !isPrefillLoading && prefillQuery.data?.autoExecute && !autoSubmitError ? prefillQuery.data : null
  const showWizard = !isPrefillLoading && !autoSubmitPrefill

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex justify-end">
        <GenerateContextDialog />
      </div>

      {prefillQuery.isError ? (
        <Alert variant="destructive">
          <IconAlertCircle />
          <AlertTitle>{t('prefill.errorTitle')}</AlertTitle>
          <AlertDescription>{t('prefill.errorDescription', { message: prefillQuery.error.message })}</AlertDescription>
        </Alert>
      ) : null}

      {autoSubmitError ? <ExecutionSubmitErrorAlert message={autoSubmitError} t={t} /> : null}

      {isPrefillLoading ? (
        <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-muted-foreground">
          <Spinner />
          <span>{t('prefill.loadingDescription')}</span>
        </div>
      ) : null}

      {autoSubmitPrefill ? (
        <ExecutionAutoSubmitter
          key={prefillQuery.dataUpdatedAt}
          prefill={autoSubmitPrefill}
          maxWorkers={appLimits.maxWorkers}
          maxRetries={appLimits.maxRetries}
          onFailed={(message) => setAutoSubmitFailure({ prefill: autoSubmitPrefill, message })}
        />
      ) : null}

      {showWizard ? (
        <ExecutionWizard
          key={prefillQuery.dataUpdatedAt}
          initialDraft={prefillQuery.data?.draft}
          initialStep={prefillQuery.data?.initialStep}
        />
      ) : null}
    </div>
  )
}
