import { useMemo } from 'react'
import { usePlaygroundStore } from '../store/playgroundStore'

export function InsightRail() {
  const metrics = usePlaygroundStore((s) => s.metrics)
  const lagHistory = usePlaygroundStore((s) => s.lagHistory)
  const lastDuration = usePlaygroundStore((s) => s.lastDuration)

  const mean = Number.parseFloat(metrics?.eventLoopLag.mean ?? '0') || 0
  const max = Number.parseFloat(metrics?.eventLoopLag.max ?? '0') || 0
  const gaugePct = Math.min(100, (mean / Math.max(max, 20, mean * 1.2 || 1)) * 100)

  const spark = useMemo(() => {
    if (lagHistory.length < 2) return ''
    const w = 120
    const h = 36
    const peak = Math.max(...lagHistory, 1)
    return lagHistory
      .map((v, i) => {
        const x = (i / (lagHistory.length - 1)) * w
        const y = h - (v / peak) * (h - 4) - 2
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [lagHistory])

  return (
    <aside className="insight-rail" aria-label="Live metrics">
      <div className="insight-block lag-block">
        <p className="insight-label">Event loop lag</p>
        <p className="insight-question">How delayed is the next tick?</p>
        <p className="lag-value">
          {mean.toFixed(2)}
          <span className="unit">ms</span>
        </p>
        <div className="lag-gauge" aria-hidden>
          <div
            className="lag-fill"
            style={{ width: `${gaugePct}%` }}
          />
        </div>
        <svg className="lag-spark" viewBox="0 0 120 36" aria-hidden>
          {spark && (
            <path d={spark} fill="none" stroke="currentColor" strokeWidth="2" />
          )}
        </svg>
        <p className="lag-meta">
          max {max.toFixed(2)} ms · min{' '}
          {Number.parseFloat(metrics?.eventLoopLag.min ?? '0').toFixed(2)} ms
        </p>
      </div>

      <div className="insight-block">
        <p className="insight-label">Active requests</p>
        <p className="insight-number">{metrics?.activeRequests ?? 0}</p>
      </div>

      <div className="insight-block compare">
        <p className="insight-label">Completed</p>
        <div className="compare-row">
          <div>
            <span className="tag sync">Sync</span>
            <strong>{metrics?.syncRequests ?? 0}</strong>
          </div>
          <div>
            <span className="tag async">Async</span>
            <strong>{metrics?.asyncRequests ?? 0}</strong>
          </div>
        </div>
      </div>

      <div className="insight-block">
        <p className="insight-label">Average latency</p>
        <p className="insight-number">
          {metrics?.averageLatency ?? 0}
          <span className="unit">ms</span>
        </p>
        {lastDuration != null && (
          <p className="last-duration">Last response · {lastDuration} ms</p>
        )}
      </div>
    </aside>
  )
}
