import type { Metrics, SimulationResponse } from './types'

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

export function getApiBase(): string {
  return API_BASE.replace(/\/$/, '')
}

export async function triggerSync(): Promise<SimulationResponse> {
  const res = await fetch(`${getApiBase()}/sync`)
  if (!res.ok) throw new Error(`Sync failed (${res.status})`)
  return res.json()
}

export async function triggerAsync(): Promise<SimulationResponse> {
  const res = await fetch(`${getApiBase()}/async`)
  if (!res.ok) throw new Error(`Async failed (${res.status})`)
  return res.json()
}

export async function fetchMetrics(): Promise<Metrics> {
  const res = await fetch(`${getApiBase()}/metrics`)
  if (!res.ok) throw new Error(`Metrics failed (${res.status})`)
  return res.json()
}

export function createEventSource(): EventSource {
  return new EventSource(`${getApiBase()}/events`)
}
