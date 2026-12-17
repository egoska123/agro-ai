import type { Dispatch, SetStateAction } from 'react'
import type { Props, RecordRow } from '../model/campaign'

export interface StepProps {
  c: RecordRow
  agents: RecordRow[]
  profiles: RecordRow[]
  bases: RecordRow[]
  allowedById: Map<string, RecordRow>
  audience: string[]
  knowledge: RecordRow[]
  search: string
  setSearch: (q: string) => void
  kbSearch: string
  setKbSearch: (q: string) => void
  update: (patch: RecordRow) => void
  setData: Props['setData']
  importAudience: (file: File) => Promise<void>
  loadKnowledge: (file: File) => Promise<void>
  setIssue: (message: string) => void
  restPreview: string | null
  setRestPreview: (id: string | null) => void
  validate: (step: number) => string
  simulation: boolean
  setSimulation: (value: boolean) => void
  setStep: (step: number) => void
}

export interface WizardProps extends StepProps {
  step: number
  setEditing: Dispatch<SetStateAction<RecordRow | null>>
  issue: string
  advance: () => void
  save: () => void
  start: () => void
}
