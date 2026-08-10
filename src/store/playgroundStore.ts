import { create } from 'zustand'
import type {
  CoachStep,
  EvidenceTab,
  ExperimentMode,
  Metrics,
  RequestState,
  RuntimeEvent,
} from '../api/types'
import { isBlockingStage, laneForStage } from '../lib/stages'
import {
  createEventSource,
  fetchMetrics,
  triggerAsync,
  triggerSync,
} from '../api/client'

const COACH_KEY = 'aio-playground-coach-done'
const MAX_REQUESTS = 40
const MAX_LOGS = 200
const MAX_LAG_HISTORY = 40
/** Minimum time between applying stages so each step is visible */
const STAGE_PLAYBACK_MS = 280

interface PlaygroundState {
  connection: 'connecting' | 'connected' | 'disconnected'
  requests: Record<string, RequestState>
  requestOrder: string[]
  logs: RuntimeEvent[]
  metrics: Metrics | null
  lagHistory: number[]
  lastDuration: number | null
  mode: ExperimentMode
  burstSize: number
  busy: boolean
  error: string | null
  evidenceTab: EvidenceTab
  coachStep: CoachStep
  coachVisible: boolean
  transitionFlash: 'to-libuv' | 'to-main' | null
  selectedRequestId: string | null

  setMode: (mode: ExperimentMode) => void
  setBurstSize: (n: number) => void
  setEvidenceTab: (tab: EvidenceTab) => void
  selectRequest: (id: string | null) => void
  advanceCoach: () => void
  dismissCoach: () => void
  clearFlash: () => void
  ingestEvent: (event: RuntimeEvent) => void
  connect: () => () => void
  startMetricsPolling: () => () => void
  runSync: () => Promise<void>
  runAsync: () => Promise<void>
  runBurst: () => Promise<void>
}

function emptyMetrics(): Metrics {
  return {
    activeRequests: 0,
    completedRequests: 0,
    syncRequests: 0,
    asyncRequests: 0,
    totalLatency: 0,
    averageLatency: 0,
    eventLoopLag: { mean: '0.00', max: '0.00', min: '0.00' },
  }
}

function loadCoachDone(): boolean {
  try {
    return localStorage.getItem(COACH_KEY) === '1'
  } catch {
    return false
  }
}

function markCoachDone() {
  try {
    localStorage.setItem(COACH_KEY, '1')
  } catch {
    /* ignore */
  }
}

/** Per-request queues so rapid SSE bursts still play stage-by-stage */
const playbackQueues = new Map<string, RuntimeEvent[]>()
const playbackTimers = new Map<string, number>()

function applyEventToState(
  s: PlaygroundState,
  event: RuntimeEvent,
): Partial<PlaygroundState> {
  const existing = s.requests[event.requestId]
  const lane = laneForStage(event.stage, event.type)
  const blocking = isBlockingStage(event.stage, event.type)
  const completed = event.stage === 'completed'

  let transitionFlash = s.transitionFlash
  if (event.stage === 'delegated_to_libuv') transitionFlash = 'to-libuv'
  if (event.stage === 'callback_executing') transitionFlash = 'to-main'

  const nextRequest: RequestState = existing
    ? {
        ...existing,
        stages: [...existing.stages, event],
        currentStage: event.stage,
        lane: completed ? 'done' : lane,
        blocking,
        completed,
        lastUpdatedAt: event.timestamp,
      }
    : {
        requestId: event.requestId,
        type: event.type,
        stages: [event],
        currentStage: event.stage,
        lane: completed ? 'done' : lane,
        blocking,
        completed,
        startedAt: event.timestamp,
        lastUpdatedAt: event.timestamp,
      }

  let requestOrder = s.requestOrder.includes(event.requestId)
    ? s.requestOrder
    : [...s.requestOrder, event.requestId]

  let requests = { ...s.requests, [event.requestId]: nextRequest }

  if (requestOrder.length > MAX_REQUESTS) {
    const drop = requestOrder.slice(0, requestOrder.length - MAX_REQUESTS)
    requestOrder = requestOrder.slice(-MAX_REQUESTS)
    requests = Object.fromEntries(
      Object.entries(requests).filter(([id]) => !drop.includes(id)),
    )
  }

  return {
    requests,
    requestOrder,
    logs: [...s.logs, event].slice(-MAX_LOGS),
    transitionFlash,
    selectedRequestId: s.selectedRequestId ?? event.requestId,
  }
}

function drainPlayback(
  requestId: string,
  get: () => PlaygroundState,
  set: (
    partial:
      | Partial<PlaygroundState>
      | ((s: PlaygroundState) => Partial<PlaygroundState>),
  ) => void,
) {
  const queue = playbackQueues.get(requestId)
  if (!queue || queue.length === 0) {
    playbackQueues.delete(requestId)
    playbackTimers.delete(requestId)
    return
  }

  const event = queue.shift()!
  set((s) => applyEventToState(s, event))

  if (
    event.stage === 'delegated_to_libuv' ||
    event.stage === 'callback_executing'
  ) {
    window.setTimeout(() => get().clearFlash(), 700)
  }

  if (queue.length === 0) {
    playbackQueues.delete(requestId)
    playbackTimers.delete(requestId)
    return
  }

  const delay =
    event.stage.includes('processing') || event.stage.includes('file_read')
      ? STAGE_PLAYBACK_MS + 220
      : STAGE_PLAYBACK_MS

  const timer = window.setTimeout(() => drainPlayback(requestId, get, set), delay)
  playbackTimers.set(requestId, timer)
}

export const usePlaygroundStore = create<PlaygroundState>((set, get) => ({
  connection: 'connecting',
  requests: {},
  requestOrder: [],
  logs: [],
  metrics: emptyMetrics(),
  lagHistory: [],
  lastDuration: null,
  mode: 'sync',
  burstSize: 5,
  busy: false,
  error: null,
  evidenceTab: 'timeline',
  coachStep: loadCoachDone() ? 3 : 0,
  coachVisible: !loadCoachDone(),
  transitionFlash: null,
  selectedRequestId: null,

  setMode: (mode) => set({ mode }),
  setBurstSize: (burstSize) => set({ burstSize }),
  setEvidenceTab: (evidenceTab) => set({ evidenceTab }),
  selectRequest: (selectedRequestId) => set({ selectedRequestId }),
  clearFlash: () => set({ transitionFlash: null }),

  advanceCoach: () => {
    const { coachStep } = get()
    if (coachStep >= 3) return
    const next = (coachStep + 1) as CoachStep
    if (next >= 3) {
      markCoachDone()
      set({ coachStep: 3, coachVisible: false })
    } else {
      set({ coachStep: next })
    }
  },

  dismissCoach: () => {
    markCoachDone()
    set({ coachStep: 3, coachVisible: false })
  },

  ingestEvent: (event) => {
    if (get().connection !== 'connected') set({ connection: 'connected' })

    const id = event.requestId
    const queue = playbackQueues.get(id) ?? []
    queue.push(event)
    playbackQueues.set(id, queue)

    if (!playbackTimers.has(id)) {
      // Start draining immediately so the first stage appears without delay
      const timer = window.setTimeout(() => drainPlayback(id, get, set), 0)
      playbackTimers.set(id, timer)
    }
  },

  connect: () => {
    set({ connection: 'connecting' })
    const es = createEventSource()

    es.onopen = () => set({ connection: 'connected', error: null })
    es.onerror = () => set({ connection: 'disconnected' })
    es.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data) as RuntimeEvent
        get().ingestEvent(event)
      } catch {
        /* ignore */
      }
    }

    return () => {
      es.close()
      for (const timer of playbackTimers.values()) {
        window.clearTimeout(timer)
      }
      playbackTimers.clear()
      playbackQueues.clear()
      set({ connection: 'disconnected' })
    }
  },

  startMetricsPolling: () => {
    let cancelled = false

    const tick = async () => {
      try {
        const metrics = await fetchMetrics()
        if (cancelled) return
        const mean = Number.parseFloat(metrics.eventLoopLag.mean) || 0
        set((s) => ({
          metrics,
          lagHistory: [...s.lagHistory, mean].slice(-MAX_LAG_HISTORY),
        }))
      } catch {
        /* keep last metrics */
      }
    }

    tick()
    const id = window.setInterval(tick, 750)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  },

  runSync: async () => {
    set({ busy: true, error: null, mode: 'sync' })
    try {
      const res = await triggerSync()
      set((s) => ({
        lastDuration: res.duration,
        requests: s.requests[res.requestId]
          ? {
              ...s.requests,
              [res.requestId]: {
                ...s.requests[res.requestId],
                duration: res.duration,
              },
            }
          : s.requests,
      }))
      if (get().coachVisible && get().coachStep === 0) get().advanceCoach()
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Sync request failed' })
    } finally {
      set({ busy: false })
    }
  },

  runAsync: async () => {
    set({ busy: true, error: null, mode: 'async' })
    try {
      const res = await triggerAsync()
      set((s) => ({
        lastDuration: res.duration,
        requests: s.requests[res.requestId]
          ? {
              ...s.requests,
              [res.requestId]: {
                ...s.requests[res.requestId],
                duration: res.duration,
              },
            }
          : s.requests,
      }))
      if (get().coachVisible && get().coachStep === 1) get().advanceCoach()
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Async request failed' })
    } finally {
      set({ busy: false })
    }
  },

  runBurst: async () => {
    const { burstSize, coachVisible, coachStep } = get()
    set({ busy: true, error: null, mode: 'burst' })
    try {
      const results = await Promise.all(
        Array.from({ length: burstSize }, () => triggerSync()),
      )
      const last = results[results.length - 1]
      set({ lastDuration: last?.duration ?? null })
      if (coachVisible && coachStep === 2) get().advanceCoach()
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Burst failed' })
    } finally {
      set({ busy: false })
    }
  },
}))
