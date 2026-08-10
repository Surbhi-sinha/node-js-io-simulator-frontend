import { useMemo } from 'react'
import { usePlaygroundStore } from '../store/playgroundStore'
import { STAGE_LABELS, shortRequestId, stageGroup } from '../lib/stages'
import type { RequestState } from '../api/types'

function TimelineRow({ request }: { request: RequestState }) {
  const selectedRequestId = usePlaygroundStore((s) => s.selectedRequestId)
  const selectRequest = usePlaygroundStore((s) => s.selectRequest)

  const segments = useMemo(() => {
    if (request.stages.length === 0) return []
    const start = request.stages[0].timestamp
    const end = request.stages[request.stages.length - 1].timestamp
    const span = Math.max(end - start, 1)

    return request.stages.map((ev, i) => {
      const next = request.stages[i + 1]
      const from = ((ev.timestamp - start) / span) * 100
      const to = next
        ? ((next.timestamp - start) / span) * 100
        : Math.min(100, from + 4)
      return {
        key: `${ev.sequence}-${ev.stage}`,
        stage: ev.stage,
        group: stageGroup(ev.stage),
        left: from,
        width: Math.max(to - from, 1.5),
        label: STAGE_LABELS[ev.stage] ?? ev.stage,
      }
    })
  }, [request.stages])

  const elapsed =
    request.duration ??
    Math.max(0, request.lastUpdatedAt - request.startedAt)

  return (
    <button
      type="button"
      className={`timeline-row ${request.type} ${selectedRequestId === request.requestId ? 'selected' : ''}`}
      onClick={() => selectRequest(request.requestId)}
    >
      <div className="timeline-meta">
        <span className={`type-dot ${request.type}`} />
        <span className="timeline-id">{shortRequestId(request.requestId)}</span>
        <span className="timeline-dur">{elapsed} ms</span>
      </div>
      <div className="timeline-bar">
        {segments.map((seg) => (
          <span
            key={seg.key}
            className={`seg seg-${seg.group}`}
            style={{ left: `${seg.left}%`, width: `${seg.width}%` }}
            title={seg.label}
          />
        ))}
        {!request.completed && <span className="seg-live" />}
      </div>
    </button>
  )
}

export function RequestTimeline() {
  const requestOrder = usePlaygroundStore((s) => s.requestOrder)
  const requests = usePlaygroundStore((s) => s.requests)

  const list = [...requestOrder]
    .reverse()
    .map((id) => requests[id])
    .filter((r): r is RequestState => Boolean(r))
    .slice(0, 12)

  if (list.length === 0) {
    return (
      <div className="evidence-empty">
        Run Sync or Async to build a stage timeline.
      </div>
    )
  }

  return (
    <div className="timeline-list">
      {list.map((r) => (
        <TimelineRow key={r.requestId} request={r} />
      ))}
    </div>
  )
}
