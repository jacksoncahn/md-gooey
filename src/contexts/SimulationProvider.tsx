import { type ReactNode, useState } from 'react'
import { SimulationContext } from '@/contexts/SimulationContext'
import type { SimulationParamsDraftInput } from '@/lib/backend/schemas/simulation'
import {
  createSimulation as createSimulationRequest,
  getSimulation as getSimulationRequest,
  updateSimulation as updateSimulationRequest
} from '@/lib/backend/api'
import type { SimulationRecord } from '@/lib/backend/client/mapping'
import type {
  ForceField,
  WaterModel,
  BoxType,
  PositiveIonType,
  NegativeIonType,
  EquilibrationOptions,
  ProteinMetadata,
  SolventGroup
} from '@/types/simulation.types'

export const SimulationProvider = ({ children }: { children: ReactNode }) => {
  const simulationId = ''
  const [currentSimulation, setCurrentSimulation] = useState<{
    id: string
    currentVersion?: number
    simName?: string
    simulation_params?: SimulationParamsDraftInput
  }>({ id: simulationId })
  const [simName, setSimName] = useState('')
  const [simulationParams, setSimulationParams] = useState<SimulationParamsDraftInput>({})

  const createSimulation = async () => {
    const result = await createSimulationRequest({ simName, settings: simulationParams })
    setCurrentSimulation({
      id: result.id,
      currentVersion: result.version,
      simName,
      simulation_params: simulationParams
    })
    return result
  }

  const updateSimulation = async () => {
    if (
      !currentSimulation.id ||
      currentSimulation.currentVersion === undefined ||
      currentSimulation.simName === undefined ||
      currentSimulation.simulation_params === undefined
    ) {
      throw new Error('Cannot update a simulation before loading or creating it')
    }

    const result = await updateSimulationRequest({
      simulationId: currentSimulation.id,
      expectedVersion: currentSimulation.currentVersion,
      saved: {
        simName: currentSimulation.simName,
        settings: currentSimulation.simulation_params
      },
      edited: { simName, settings: simulationParams }
    })

    if (result) {
      setCurrentSimulation({
        id: result.id,
        currentVersion: result.version,
        simName,
        simulation_params: simulationParams
      })
    }

    return result
  }

  const getSimulationById = async (id: string): Promise<SimulationRecord | null> => {
    const simulation = await getSimulationRequest(id)
    if (simulation) {
      setCurrentSimulation(simulation)
      setSimName(simulation.simName)
      setSimulationParams(simulation.simulation_params)
    }
    return simulation
  }

  const updateSimulationParam = <K extends keyof SimulationParamsDraftInput>(
    key: K,
    value: SimulationParamsDraftInput[K]
  ) => {
    setSimulationParams(previous => ({ ...previous, [key]: value }))
  }

  const updateGromacsVersion = (version: string) =>
    updateSimulationParam('gromacsVersion', version as SimulationParamsDraftInput['gromacsVersion'])
  const updateSimulationName = (name: string) => setSimName(name)
  const updateProteinId = (proteinId: string) => updateSimulationParam('proteinId', proteinId)
  const updateCleanProtein = (cleanProtein: boolean) => updateSimulationParam('cleanProtein', cleanProtein)
  const updateProteinMetadata = (metadata: ProteinMetadata | null) => updateSimulationParam('proteinMetadata', metadata)
  const updateForceField = (forceField: ForceField) => updateSimulationParam('forceField', forceField)
  const updateWaterModel = (waterModel: WaterModel | null) =>
    updateSimulationParam('waterModel', waterModel)
  const updateBoxDistance = (distance: number) => updateSimulationParam('boxDistance', distance)
  const updateBoxType = (boxType: BoxType) => updateSimulationParam('boxType', boxType)
  const updatePositiveIon = (ion: PositiveIonType) => updateSimulationParam('positiveIon', ion)
  const updateNegativeIon = (ion: NegativeIonType) => updateSimulationParam('negativeIon', ion)
  const updateSolventGroup = (group: SolventGroup) => updateSimulationParam('solventGroup', group)
  const updateIonConcentration = (concentration: number | null) =>
    updateSimulationParam('ionConcentration', concentration)
  const updateNeutralizeSystem = (neutralize: boolean) => updateSimulationParam('neutralizeSystem', neutralize)
  const updateUseGpu = (useGpu: boolean) => updateSimulationParam('useGpu', useGpu)
  const updateEquilibration = (equilibration: EquilibrationOptions) =>
    updateSimulationParam('equilibrationOptions', equilibration)
  const updateEnableMaxIonsWarning = (enabled: boolean) => updateSimulationParam('enableMaxIonsWarning', enabled)
  const updateIonMaxWarnings = (maxIonWarnings: number | null) =>
    updateSimulationParam('maxIonWarnings', maxIonWarnings)
  const updateEnableMaxMinimizationWarning = (enabled: boolean) =>
    updateSimulationParam('enableMaxMinimizationWarning', enabled)
  const updateMinimizationMaxWarnings = (maxWarnings: number | null) =>
    updateSimulationParam('maxMinimizationWarnings', maxWarnings)
  const updateEnableMaxEquilibrationWarning = (enabled: boolean) =>
    updateSimulationParam('enableMaxEquilibrationWarning', enabled)
  const updateMaxEquilibrationWarnings = (maxWarnings: number | null) =>
    updateSimulationParam('maxEquilibrationWarnings', maxWarnings)
  const updateEnableRunSimulationWarning = (enabled: boolean) =>
    updateSimulationParam('enableRunSimulationWarning', enabled)
  const updateMaxRunSimulationWarnings = (maxWarnings: number | null) =>
    updateSimulationParam('maxRunSimulationWarnings', maxWarnings)

  const updateVerification = (field: 'temperature' | 'pressure' | 'system_volume', value: boolean) => {
    setSimulationParams(previous => ({
      ...previous,
      verificationParams: {
        temperature: previous.verificationParams?.temperature ?? false,
        pressure: previous.verificationParams?.pressure ?? false,
        system_volume: previous.verificationParams?.system_volume ?? false,
        [field]: value
      }
    }))
  }

  const completeSimulation = () => {
    if (!simName || Object.keys(simulationParams).length === 0) {
      return
    }

    setCurrentSimulation({ id: simulationId })
    setSimName('')
    setSimulationParams({})
  }

  const resetSimulation = () => {
    setCurrentSimulation({ id: simulationId })
    setSimName('')
    setSimulationParams({})
  }

  return (
    <SimulationContext.Provider
      value={{
        currentSimulation,
        simName,
        simulationParams,
        createSimulation,
        updateSimulation,
        getSimulationById,
        updateGromacsVersion,
        updateSimulationName,
        updateProteinId,
        updateCleanProtein,
        updateProteinMetadata,
        updateForceField,
        updateWaterModel,
        updateBoxDistance,
        updateBoxType,
        updatePositiveIon,
        updateNegativeIon,
        updateSolventGroup,
        updateIonConcentration,
        updateNeutralizeSystem,
        updateUseGpu,
        updateEquilibration,
        updateVerification,
        updateEnableMaxIonsWarning,
        updateIonMaxWarnings,
        updateEnableMaxMinimizationWarning,
        updateMinimizationMaxWarnings,
        updateEnableMaxEquilibrationWarning,
        updateMaxEquilibrationWarnings,
        updateEnableRunSimulationWarning,
        updateMaxRunSimulationWarnings,
        completeSimulation,
        resetSimulation
      }}
    >
      {children}
    </SimulationContext.Provider>
  )
}
