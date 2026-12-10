import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IconAlertCircle } from '@tabler/icons-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { GenerateContextDialog } from '../components/generate-context-dialog'
import ExecutionWizard from '../components/execution-wizard'
import { useExecutionWizardPrefill } from '../hooks/use-execution-wizard-prefill'
import { getExecutionWizardPrefillParams } from '../lib/execution-wizard-prefill-params'

export default function ExecutionCreatePage() {
  const { t } = useTranslation('executions')
  const [searchParams] = useSearchParams()
  const prefillParams = getExecutionWizardPrefillParams(searchParams)
  const prefillQuery = useExecutionWizardPrefill(prefillParams)
  const isPrefillLoading = prefillParams !== null && prefillQuery.isPending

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

      {isPrefillLoading ? (
        <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-muted-foreground">
          <Spinner />
          <span>{t('prefill.loadingDescription')}</span>
        </div>
      ) : (
        <ExecutionWizard
          key={prefillQuery.dataUpdatedAt}
          initialDraft={prefillQuery.data?.draft}
          initialStep={prefillQuery.data?.initialStep}
        />
      )}
    </div>
  )
}
