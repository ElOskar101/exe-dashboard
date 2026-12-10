import { useQuery } from '@tanstack/react-query'
import { executionWizardKeys } from '../lib/execution-wizard-query-keys'
import { resolveExecutionWizardPrefill } from '../lib/execution-wizard-prefill'
import type { ExecutionWizardPrefillParams } from '../lib/execution-wizard-prefill-params'

/**
 * Loads the wizard draft described by the URL. Runs once per link and is dropped on unmount
 * because the resolved draft carries the decrypted bot password.
 */
export const useExecutionWizardPrefill = (params: ExecutionWizardPrefillParams | null) =>
  useQuery({
    queryKey: executionWizardKeys.prefill(params ?? {}),
    queryFn: () => resolveExecutionWizardPrefill(params ?? {}),
    enabled: params !== null,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
  })
