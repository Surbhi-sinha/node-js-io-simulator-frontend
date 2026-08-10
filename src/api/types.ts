export type RequestType = 'sync' | 'async'

export type Lane = 'main' | 'libuv' | 'callback' | 'done'

export interface RuntimeEvent {
  sequence: number
  requestId: string
  type: RequestType
  stage: string
  message: string
  metadata?: Record<string, unknown>
  timestamp: number
  isoTime: string
}

export interface Metrics {
  activeRequests: number
  completedRequests: number
  syncRequests: number
  asyncRequests: number
  totalLatency: number
  averageLatency: number
  eventLoopLag: {
    mean: string
    max: string
    min: string
  }
}

export interface SimulationResponse {
  requestId: string
  type: RequestType
  duration: number
  result?: number
}

export interface RequestState {
  requestId: string
  type: RequestType
  stages: RuntimeEvent[]
  currentStage: string
  lane: Lane
  blocking: boolean
  completed: boolean
  startedAt: number
  lastUpdatedAt: number
  duration?: number
}

export type ExperimentMode = 'sync' | 'async' | 'burst'
export type CoachStep = 0 | 1 | 2 | 3
export type EvidenceTab = 'timeline' | 'logs'
