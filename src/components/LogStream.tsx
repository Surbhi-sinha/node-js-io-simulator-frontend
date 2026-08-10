import { useEffect, useRef } from 'react'
import { usePlaygroundStore } from '../store/playgroundStore'
import { STAGE_KIND, shortRequestId } from '../lib/stages'

export function LogStream() {
  const logs = usePlaygroundStore((s) => s.logs)
  const selectedRequestId = usePlaygroundStore((s) => s.selectedRequestId)
  const selectRequest = usePlaygroundStore((s) => s.selectRequest)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs.length])

  if (logs.length === 0) {
    return (
      <div className="evidence-empty">
        Stage events will stream here over SSE.
      </div>
    )
  }

  const visible = logs.slice(-80)

  return (
    <div className="log-stream" role="log" aria-live="polite">
      {visible.map((ev) => {
        const kind = STAGE_KIND[ev.stage] ?? 'actual'
        const highlighted = selectedRequestId === ev.requestId
        return (
          <button
            key={`${ev.sequence}-${ev.requestId}`}
            type="button"
            className={`log-line ${ev.type} ${highlighted ? 'selected' : ''}`}
            onClick={() => selectRequest(ev.requestId)}
          >
            <span className="log-time">
              {new Date(ev.timestamp).toLocaleTimeString()}
            </span>
            <span className="log-id">[{shortRequestId(ev.requestId)}]</span>
            <span className="log-type">{ev.type.toUpperCase()}</span>
            <span className={`log-kind ${kind}`}>{kind}</span>
            <span className="log-stage">{ev.stage}</span>
            <span className="log-msg">{ev.message}</span>
          </button>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}
