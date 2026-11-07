// The functions the UI calls to read and save simulations. Frontend-owned:
// this file is not synced. Pure logic (row conversion, cleaning) lives in the
// synced ./client/mapping.ts, which is tested in the backend repo.
import { z } from 'zod'
import { backend } from '.'
import { DataApiError } from './client/data-api'
import {
  cleanSettingsForSave,
  diffSettings,
  rowToSimulation,
  versionRowToVersion,
  type SimulationRecord,
  type SimulationRow,
  type SimulationVersionRecord,
  type SimulationVersionRow
} from './client/mapping'
import { simNameSchema, simulationParamsDraftSchema, simulationParamsSchema } from './schemas/simulation'
import type { SimulationParamsDraftInput } from './schemas/simulation'

declare const APP_VERSION: string

export type SaveResult = { id: string; version: number; isComplete: boolean }

// The settings and name failed validation; nothing was sent. `fieldErrors`
// is keyed by setting name (or `simName`).
export class SimulationValidationError extends Error {
  readonly fieldErrors: Record<string, string[]>

  constructor(fieldErrors: Record<string, string[]>) {
    super('Some settings are not valid')
    this.name = 'SimulationValidationError'
    this.fieldErrors = fieldErrors
  }
}

// The simulation was saved elsewhere (another tab or device) since it was
// loaded. Never retry automatically; offer to reload instead.
export class SimulationConflictError extends Error {
  constructor() {
    super('This simulation was changed in another tab or device. Reload to see the latest version.')
    this.name = 'SimulationConflictError'
  }
}

type SimulationInput = { simName: string; settings: Record<string, unknown> }

function validate(input: SimulationInput): { simName: string; settings: SimulationParamsDraftInput } {
  const fieldErrors: Record<string, string[]> = {}
  const name = simNameSchema.safeParse(input.simName)
  if (!name.success) {
    fieldErrors.simName = name.error.issues.map(issue => issue.message)
  }
  const settings = simulationParamsDraftSchema.safeParse(cleanSettingsForSave(input.settings))
  if (!settings.success) {
    const flattened = z.flattenError(settings.error)
    Object.assign(fieldErrors, flattened.fieldErrors)
    if (flattened.formErrors.length > 0) {
      fieldErrors.settings = flattened.formErrors
    }
  }
  if (!name.success || !settings.success) {
    throw new SimulationValidationError(fieldErrors)
  }
  return { simName: name.data, settings: settings.data }
}

function toSaveResult(result: { id: string; version: number; is_complete: boolean }): SaveResult {
  return { id: result.id, version: result.version, isComplete: result.is_complete }
}

// The signed-in user's simulations.
export async function listSimulations(): Promise<SimulationRecord[]> {
  const rows = await backend.listSimulations<SimulationRow>()
  return rows.map(rowToSimulation)
}

// One simulation, or null when it does not exist or belongs to someone else.
export async function getSimulation(id: string): Promise<SimulationRecord | null> {
  const row = await backend.getSimulation<SimulationRow>(id)
  return row ? rowToSimulation(row) : null
}

// Every saved version of a simulation, newest first.
export async function listVersions(simulationId: string): Promise<SimulationVersionRecord[]> {
  const rows = await backend.listVersions<SimulationVersionRow>(simulationId)
  return rows.map(versionRowToVersion)
}

// Saves a new simulation (a draft or complete). Throws
// SimulationValidationError without sending anything if the input is invalid.
export async function createSimulation(input: SimulationInput): Promise<SaveResult> {
  const { simName, settings } = validate(input)
  const result = await backend.createSimulation({ simName, settings, scriptGeneratorVersion: APP_VERSION })
  return toSaveResult(result)
}

// Saves the differences between `saved` (as last loaded or saved) and
// `edited` as a new version. Returns null, without a request, when nothing
// changed. Throws SimulationValidationError for invalid input and
// SimulationConflictError when expectedVersion is out of date.
export async function updateSimulation(input: {
  simulationId: string
  expectedVersion: number
  saved: SimulationInput
  edited: SimulationInput
}): Promise<SaveResult | null> {
  // Validate the full edited settings, not just the changes, so that a new
  // force field is checked against an unchanged water model.
  const edited = validate(input.edited)
  const saved = cleanSettingsForSave(input.saved.settings) as SimulationParamsDraftInput
  const changes: Record<string, unknown> = diffSettings(saved, edited.settings)
  if (edited.simName !== input.saved.simName) {
    changes.simName = edited.simName
  }
  if (Object.keys(changes).length === 0) {
    return null
  }
  try {
    const result = await backend.updateSimulation({
      simulationId: input.simulationId,
      expectedVersion: input.expectedVersion,
      changes,
      scriptGeneratorVersion: APP_VERSION
    })
    return toSaveResult(result)
  } catch (error) {
    if (error instanceof DataApiError && error.status === 409) {
      throw new SimulationConflictError()
    }
    throw error
  }
}

// For unsaved wizard drafts only: whether every required setting is filled in
// and valid. For saved simulations, use the record's isComplete instead.
export function isSimulationComplete(settings: Record<string, unknown>): boolean {
  return simulationParamsSchema.safeParse(cleanSettingsForSave(settings)).success
}
