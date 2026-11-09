import { createContext } from 'react'
import type { SimulationParamsDraftInput } from '@/lib/backend/schemas/simulation'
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

interface SimulationContextType {
  //simulationParams: switch from previous 'SimulationDraft' type to match backend SimulationParamsDraftInput type
  //additional values not part of the type but necessary for the wizard are currentSimulation
  currentSimulation: { id: string }
  simName: string
  simulationParams: SimulationParamsDraftInput
  updateGromacsVersion: (version: string) => void
  updateSimulationName: (name: string) => void
  updateProteinId: (proteinId: string) => void
  updateCleanProtein: (cleanProtein: boolean) => void
  updateProteinMetadata: (metadata: ProteinMetadata | null) => void
  updateForceField: (forceField: ForceField) => void
  updateWaterModel: (waterModel: WaterModel | null) => void
  updateBoxDistance: (distance: number) => void
  updateBoxType: (boxType: BoxType) => void
  updatePositiveIon: (ion: PositiveIonType) => void
  updateNegativeIon: (ion: NegativeIonType) => void
  updateSolventGroup: (group: SolventGroup) => void
  updateIonConcentration: (concentration: number | null) => void
  updateNeutralizeSystem: (neutralize: boolean) => void
  updateUseGpu: (useGpu: boolean) => void
  updateEquilibration: (equilibration: EquilibrationOptions) => void
  updateVerification: (field: 'temperature' | 'pressure' | 'system_volume', value: boolean) => void
  updateEnableMaxIonsWarning: (enabled: boolean) => void
  updateIonMaxWarnings: (maxIonWarnings: number | null) => void
  updateEnableMaxMinimizationWarning: (enabled: boolean) => void
  updateMinimizationMaxWarnings: (maxWarnings: number | null) => void
  updateEnableMaxEquilibrationWarning: (enabled: boolean) => void
  updateMaxEquilibrationWarnings: (maxWarnings: number | null) => void
  updateEnableRunSimulationWarning: (enabled: boolean) => void
  updateMaxRunSimulationWarnings: (maxWarnings: number | null) => void
  completeSimulation: () => void
  resetSimulation: () => void
}

export const SimulationContext = createContext<SimulationContextType | undefined>(undefined)
