import { z } from 'zod'

/**
 * Query params that preload the execution wizard from the URL, for example:
 * `/create?client=<id>&clinic=<id>&project=<name>&bot=<id>&execution=<id>&workers=2&retries=1&execute=true`
 * Authentication is separate: `key=<base64 token>` is consumed by the auth feature on startup.
 */
export const EXECUTION_PREFILL_SEARCH_PARAMS = {
  client: 'client',
  clinic: 'clinic',
  project: 'project',
  bot: 'bot',
  execution: 'execution',
  workers: 'workers',
  retries: 'retries',
  scheduledAt: 'scheduledAt',
  execute: 'execute',
} as const

const optionalTrimmedParam = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional()

const optionalBooleanParam = z
  .string()
  .trim()
  .toLowerCase()
  .transform((value) => (value === '' ? undefined : value === 'true'))
  .optional()

const executionWizardPrefillParamsSchema = z.object({
  client: optionalTrimmedParam,
  clinic: optionalTrimmedParam,
  project: optionalTrimmedParam,
  bot: optionalTrimmedParam,
  execution: optionalTrimmedParam,
  workers: optionalTrimmedParam,
  retries: optionalTrimmedParam,
  scheduledAt: optionalTrimmedParam,
  execute: optionalBooleanParam,
})

export type ExecutionWizardPrefillParams = z.infer<typeof executionWizardPrefillParamsSchema>

/** Returns `null` when the URL carries no wizard data, so the wizard starts empty. */
export const getExecutionWizardPrefillParams = (searchParams: URLSearchParams): ExecutionWizardPrefillParams | null => {
  const rawParams = Object.fromEntries(
    Object.values(EXECUTION_PREFILL_SEARCH_PARAMS).map((param) => [param, searchParams.get(param) ?? undefined]),
  )
  const params = executionWizardPrefillParamsSchema.parse(rawParams)

  return Object.values(params).some(Boolean) ? params : null
}
