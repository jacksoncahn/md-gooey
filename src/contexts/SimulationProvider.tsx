import { type ReactNode, useCallback, useState } from 'react'
import { SimulationContext } from '@/contexts/SimulationContext'
import { mdpDefaults, type SimulationParamsDraftInput } from '@/lib/backend/schemas/simulation'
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
import { useParams } from 'react-router'
import { useEffect } from 'react'

const withMdpDefaults = (settings: SimulationParamsDraftInput): SimulationParamsDraftInput => ({
  ...settings,
  temperatureK: settings.temperatureK ?? mdpDefaults.temperatureK,
  pressureBar: settings.pressureBar ?? mdpDefaults.pressureBar,
  nvtLengthPs: settings.nvtLengthPs ?? mdpDefaults.nvtLengthPs,
  nptLengthPs: settings.nptLengthPs ?? mdpDefaults.nptLengthPs,
  productionLengthNs: settings.productionLengthNs ?? mdpDefaults.productionLengthNs,
  frameIntervalPs: settings.frameIntervalPs ?? mdpDefaults.frameIntervalPs,
  timeStepFs: settings.timeStepFs ?? mdpDefaults.timeStepFs,
  bondConstraints: settings.bondConstraints ?? mdpDefaults.bondConstraints,
  minimizationAlgorithm: settings.minimizationAlgorithm ?? mdpDefaults.minimizationAlgorithm,
  minimizationForceTolerance: settings.minimizationForceTolerance ?? mdpDefaults.minimizationForceTolerance,
  minimizationMaxSteps: settings.minimizationMaxSteps ?? mdpDefaults.minimizationMaxSteps,
  thermostat: settings.thermostat ?? mdpDefaults.thermostat,
  thermostatTauPs: settings.thermostatTauPs ?? mdpDefaults.thermostatTauPs,
  barostat: settings.barostat ?? mdpDefaults.barostat,
  barostatTauPs: settings.barostatTauPs ?? mdpDefaults.barostatTauPs,
  compressibility: settings.compressibility ?? mdpDefaults.compressibility,
  restrainProtein: settings.restrainProtein ?? mdpDefaults.restrainProtein,
  energyIntervalPs: settings.energyIntervalPs ?? mdpDefaults.energyIntervalPs
})

export const SimulationProvider = ({ children }: { children: ReactNode }) => {
  
  const { id } = useParams()

  const simulationId = id? id : ''
  const [refreshOnFocus, setRefreshOnFocus] = useState(0)

  const [previousSnapshot, setPreviousSnapshot] = useState<{
    id?: string
    currentVersion?: number
    simName?: string
    simulation_params?: SimulationParamsDraftInput
  }>({ id: simulationId })

  useEffect(() => {
    async function fetchSimulation(id: string) : Promise<void>{
      try {
        console.log('calling fetchSimulation (inside SimulationProvider) for: ', id)
        const result = await getSimulationRequest(id)
        if (!result) {
          console.log('no simulation found for simulationId: ', id)
          return
        }

        setPreviousSnapshot({
          id: result.id,
          currentVersion: result.currentVersion,
          simName: result.simName,
          simulation_params: result.simulation_params
        })

        setSimulationParams(withMdpDefaults(result.simulation_params))
        setSimName(result.simName)
      } catch (error) {
        console.log('error fetching simulation from id in route params: ', error)
      }
    }

    if (simulationId !== '') {
      void fetchSimulation(simulationId)
    }
  }, [simulationId, refreshOnFocus])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setRefreshOnFocus(refresh => refresh + 1)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  const [simName, setSimName] = useState('')
  const [simulationParams, setSimulationParams] = useState<SimulationParamsDraftInput>({})

  const createSimulation = async () => {
    const result = await createSimulationRequest({ simName, settings: simulationParams })
    setPreviousSnapshot({
      id: result.id,
      currentVersion: result.version,
      simName,
      simulation_params: simulationParams
    })
    return result
  }

  const updateSimulation = async () => {
    if (
      !previousSnapshot.id ||
      previousSnapshot.currentVersion === undefined ||
      previousSnapshot.simName === undefined ||
      previousSnapshot.simulation_params === undefined
    ) {
      throw new Error('Cannot update a simulation before loading or creating it')
    }

    const result = await updateSimulationRequest({
      simulationId: previousSnapshot.id,
      expectedVersion: previousSnapshot.currentVersion,
      saved: {
        simName: previousSnapshot.simName,
        settings: previousSnapshot.simulation_params
      },
      edited: { simName, settings: simulationParams }
    })

    if (result) {
      setPreviousSnapshot({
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
      setPreviousSnapshot(simulation)
      setSimName(simulation.simName)
      setSimulationParams(withMdpDefaults(simulation.simulation_params))
    }
    return simulation
  }

  const updateSimulationParam = <K extends keyof SimulationParamsDraftInput>(
    key: K,
    value: SimulationParamsDraftInput[K]
  ) => {
    setSimulationParams(previous => ({ ...previous, [key]: value }))
  }

  const applyMdpDefaults = useCallback(() => {
    setSimulationParams(previous => withMdpDefaults(previous))
  }, [])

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

  //TODO: add density to verification params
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

    resetSimulation()
  }

  const resetSimulation = () => {
    setPreviousSnapshot({})
    setSimName('')
    setSimulationParams({})
  }

  return (
    <SimulationContext.Provider
      value={{
        previousSnapshot,
        simName,
        simulationParams,
        updateSimulationParam,
        applyMdpDefaults,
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
