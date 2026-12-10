import { getPlaywrightProjects } from '@/features/executions/shared'
import type { ExecutionWizardDraft } from '../model/execution-create'
import {
  decryptClinicBotPassword,
  getCCCExecution,
  getClinicBots,
  getClinicCarriersConfig,
  getClinicExecutionDays,
  getCustomerById,
  type ClinicCarriersConfigData,
} from '../services/ccc.service'
import { getSelectableClinicBots } from './execution-clinic-bots'
import {
  findClinicBotForPlaywrightProjectBot,
  getSelectablePlaywrightProjectBots,
  getSelectablePlaywrightProjects,
  mapPlaywrightProjectBotWithClinicBotToExecutionBot,
} from './execution-playwright-projects'
import { createEmptyDraft } from './execution-wizard-draft'
import type { ExecutionWizardPrefillParams } from './execution-wizard-prefill-params'

export const EXECUTION_WIZARD_REVIEW_STEP_INDEX = 2

export interface ExecutionWizardPrefill {
  draft: ExecutionWizardDraft
  /** Review step when the URL carries every selection, otherwise the first step. */
  initialStep: number
  autoExecute: boolean
  clinicConfigData?: ClinicCarriersConfigData
}

export class ExecutionWizardPrefillError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ExecutionWizardPrefillError'
  }
}

const PREFILL_ERRORS = {
  executeNeedsAllSelections:
    'The "execute" param needs the "client", "clinic", "project", "bot", and "execution" params.',
  clinicNeedsClient: 'The "clinic" param needs the "client" param.',
  botNeedsProjectAndClinic: 'The "bot" param needs the "project" and "clinic" params.',
  executionNeedsClinic: 'The "execution" param needs the "clinic" param.',
  clinicNotFound: (clinic: string) => `Clinic "${clinic}" does not belong to the selected client.`,
  projectNotFound: (project: string) => `Project "${project}" was not found or is inactive.`,
  botNotInProject: (bot: string) => `Bot "${bot}" is not an active bot of the selected project.`,
  botNotInClinic: (bot: string) => `Bot "${bot}" is not active for the selected clinic.`,
  executionNotFound: (execution: string) => `Execution day "${execution}" was not found for the selected clinic.`,
} as const

const assertConsistentPrefillParams = ({
  client,
  clinic,
  project,
  bot,
  execution,
  execute,
}: ExecutionWizardPrefillParams) => {
  if (execute && !(client && clinic && project && bot && execution)) {
    throw new ExecutionWizardPrefillError(PREFILL_ERRORS.executeNeedsAllSelections)
  }

  if (clinic && !client) {
    throw new ExecutionWizardPrefillError(PREFILL_ERRORS.clinicNeedsClient)
  }

  if (bot && !(project && clinic)) {
    throw new ExecutionWizardPrefillError(PREFILL_ERRORS.botNeedsProjectAndClinic)
  }

  if (execution && !clinic) {
    throw new ExecutionWizardPrefillError(PREFILL_ERRORS.executionNeedsClinic)
  }
}

/**
 * Resolves the IDs and names carried by the URL into a wizard draft using the CCC API.
 * Bot credentials are never read from the URL: the clinic bot password is decrypted through the API.
 * Throws `ExecutionWizardPrefillError` when the URL points to data that does not exist or does not match.
 */
export const resolveExecutionWizardPrefill = async (
  params: ExecutionWizardPrefillParams,
): Promise<ExecutionWizardPrefill> => {
  assertConsistentPrefillParams(params)

  const { client, clinic, project, bot, execution, execute } = params
  const draft = createEmptyDraft()

  const [customerResponse, projectsResponse, clinicBotsResponse, executionDaysResponse, clinicConfigResponse] =
    await Promise.all([
      client ? getCustomerById(client) : null,
      project ? getPlaywrightProjects() : null,
      bot && clinic ? getClinicBots(clinic) : null,
      execution && clinic ? getClinicExecutionDays(clinic) : null,
      execute && clinic ? getClinicCarriersConfig(clinic) : null,
    ])

  if (customerResponse) {
    draft.context.client = customerResponse.data._id
    draft.context.clientName = customerResponse.data.clientName
  }

  if (clinic) {
    const selectedClinic = customerResponse?.data.clinic.find((customerClinic) => customerClinic._id === clinic)

    if (!selectedClinic) {
      throw new ExecutionWizardPrefillError(PREFILL_ERRORS.clinicNotFound(clinic))
    }

    draft.context.clinic = selectedClinic._id
    draft.context.clinicName = selectedClinic.clinicName
  }

  const selectedProject = getSelectablePlaywrightProjects(projectsResponse?.data).find(
    (candidate) => candidate.name === project,
  )

  if (project) {
    if (!selectedProject) {
      throw new ExecutionWizardPrefillError(PREFILL_ERRORS.projectNotFound(project))
    }

    draft.context.project = selectedProject.name
  }

  if (bot) {
    const selectedBot = getSelectablePlaywrightProjectBots(selectedProject).find((candidate) => candidate._id === bot)

    if (!selectedBot) {
      throw new ExecutionWizardPrefillError(PREFILL_ERRORS.botNotInProject(bot))
    }

    const selectedClinicBot = findClinicBotForPlaywrightProjectBot(
      selectedBot,
      getSelectableClinicBots(clinicBotsResponse?.data ?? []),
    )

    if (!selectedClinicBot) {
      throw new ExecutionWizardPrefillError(PREFILL_ERRORS.botNotInClinic(bot))
    }

    const passwordResponse = await decryptClinicBotPassword(selectedClinicBot._id)

    draft.bot = mapPlaywrightProjectBotWithClinicBotToExecutionBot(
      selectedBot,
      selectedClinicBot,
      passwordResponse.data,
    )
  }

  if (execution) {
    const selectedDay = executionDaysResponse?.data.find((day) => !day.trashed && day._id === execution)

    if (!selectedDay) {
      throw new ExecutionWizardPrefillError(PREFILL_ERRORS.executionNotFound(execution))
    }

    const { data: cccExecution } = await getCCCExecution(selectedDay._id)

    draft.execution.execution = selectedDay._id
    draft.execution.executionName = selectedDay.sheetName
    draft.execution.patients = cccExecution.rows.map(({ _id, cells, fileNames }) => ({ id: _id, ...cells, fileNames }))
  }

  draft.execution.workers = params.workers ?? draft.execution.workers
  draft.execution.retries = params.retries ?? draft.execution.retries

  if (params.scheduledAt) {
    draft.execution.scheduleMode = 'scheduled'
    draft.execution.scheduledAt = params.scheduledAt
  }

  const hasEverySelection = Boolean(client && clinic && project && bot && execution)

  return {
    draft,
    initialStep: hasEverySelection ? EXECUTION_WIZARD_REVIEW_STEP_INDEX : 0,
    autoExecute: Boolean(execute),
    ...(clinicConfigResponse ? { clinicConfigData: clinicConfigResponse.data } : {}),
  }
}
