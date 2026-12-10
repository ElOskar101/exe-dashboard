import type { ExecutionWizardPrefillParams } from './execution-wizard-prefill-params'

export const executionWizardKeys = {
  all: ['execution-wizard'] as const,
  clinic: (clinicId: string) => [...executionWizardKeys.all, 'clinic', clinicId] as const,
  clinicBots: (clinicId: string) => [...executionWizardKeys.all, 'clinic-bots', clinicId] as const,
  clinicCarriersConfig: (clinicId: string) => [...executionWizardKeys.all, 'clinic-carriers-config', clinicId] as const,
  clinicExecutionDays: (clinicId: string) => [...executionWizardKeys.all, 'clinic-execution-days', clinicId] as const,
  customer: (customerId: string) => [...executionWizardKeys.all, 'customer', customerId] as const,
  customers: () => [...executionWizardKeys.all, 'customers'] as const,
  customerSearch: (customerSearch: string, options: { limit?: number } = {}) =>
    [...executionWizardKeys.all, 'customer-search', customerSearch, options] as const,
  prefill: (params: ExecutionWizardPrefillParams) => [...executionWizardKeys.all, 'prefill', params] as const,
  playwrightProjects: () => [...executionWizardKeys.all, 'playwright-projects'] as const,
}
