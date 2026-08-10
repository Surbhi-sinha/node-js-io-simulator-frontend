import type { Lane, RequestType } from '../api/types'

/** Stages that are pedagogical simulations vs real application events */
export const STAGE_KIND: Record<string, 'actual' | 'simulated'> = {
  received: 'actual',
  queued: 'simulated',
  main_thread_start: 'actual',
  file_read_start: 'actual',
  file_read_complete: 'actual',
  cpu_processing_start: 'actual',
  cpu_processing_complete: 'actual',
  delegated_to_libuv: 'actual',
  worker_started: 'simulated',
  worker_processing: 'simulated',
  worker_completed: 'simulated',
  callback_queued: 'simulated',
  callback_executing: 'actual',
  main_thread_end: 'actual',
  response_sent: 'actual',
  completed: 'actual',
}

export const STAGE_LABELS: Record<string, string> = {
  received: 'Received',
  queued: 'Queued',
  main_thread_start: 'Main thread start',
  file_read_start: 'File read start',
  file_read_complete: 'File read complete',
  cpu_processing_start: 'CPU processing',
  cpu_processing_complete: 'CPU complete',
  delegated_to_libuv: 'Delegated to libuv',
  worker_started: 'Worker started',
  worker_processing: 'Worker processing',
  worker_completed: 'Worker completed',
  callback_queued: 'Callback queued',
  callback_executing: 'Callback executing',
  main_thread_end: 'Main thread end',
  response_sent: 'Response sent',
  completed: 'Completed',
}

const BLOCKING_STAGES = new Set([
  'file_read_start',
  'file_read_complete',
  'cpu_processing_start',
  'cpu_processing_complete',
])

export function laneForStage(stage: string, _type: RequestType): Lane {
  if (stage === 'completed') return 'done'

  if (
    stage === 'delegated_to_libuv' ||
    stage.startsWith('worker_')
  ) {
    return 'libuv'
  }

  if (stage === 'callback_queued') {
    return 'callback'
  }

  return 'main'
}

export function isBlockingStage(stage: string, type: RequestType): boolean {
  return type === 'sync' && BLOCKING_STAGES.has(stage)
}

export function shortRequestId(requestId: string): string {
  const parts = requestId.split('-')
  if (parts.length < 2) return requestId.slice(0, 10)
  return `${parts[0]}-${parts[1].slice(0, 6)}`
}

export function stageGroup(stage: string): 'main' | 'libuv' | 'callback' | 'other' {
  if (
    stage.startsWith('file_') ||
    stage.startsWith('cpu_') ||
    stage.startsWith('main_') ||
    stage === 'received' ||
    stage === 'queued' ||
    stage === 'response_sent' ||
    stage === 'completed' ||
    stage === 'callback_executing'
  ) {
    return 'main'
  }
  if (stage === 'delegated_to_libuv' || stage.startsWith('worker_')) {
    return 'libuv'
  }
  if (stage === 'callback_queued') {
    return 'callback'
  }
  return 'other'
}
