import { usePlaygroundStore } from '../store/playgroundStore'
import { STAGE_LABELS, shortRequestId } from '../lib/stages'
import type { Lane, RequestState } from '../api/types'

const LANES: { id: Lane; title: string; hint: string }[] = [
  { id: 'main', title: 'Main Thread', hint: 'JavaScript execution' },
  { id: 'libuv', title: 'Libuv Worker Pool', hint: 'Background I/O' },
  { id: 'callback', title: 'Callback Queue', hint: 'Waiting for the event loop' },
]

function Token({
  request,
  selected,
  onSelect,
}: {
  request: RequestState
  selected: boolean
  onSelect: () => void
}) {
  const label = STAGE_LABELS[request.currentStage] ?? request.currentStage

  return (
    <button
      type="button"
      className={[
        'token',
        request.type,
        request.blocking ? 'blocking' : '',
        request.completed ? 'completed' : 'active',
        selected ? 'selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onSelect}
      title={`${request.requestId} · ${label}`}
      style={{
        // staggered position within lane for multiple tokens
        animationDelay: `${(request.startedAt % 7) * 40}ms`,
      }}
    >
      <span className="token-id">{shortRequestId(request.requestId)}</span>
      <span className="token-stage">{label}</span>
      {request.blocking && <span className="token-flag">BLOCKING</span>}
      {!request.completed && (
        <span className="token-pulse" aria-hidden />
      )}
    </button>
  )
}

export function ArchitectureStage() {
  const requestOrder = usePlaygroundStore((s) => s.requestOrder)
  const requests = usePlaygroundStore((s) => s.requests)
  const selectedRequestId = usePlaygroundStore((s) => s.selectedRequestId)
  const selectRequest = usePlaygroundStore((s) => s.selectRequest)
  const transitionFlash = usePlaygroundStore((s) => s.transitionFlash)

  const active = requestOrder
    .map((id) => requests[id])
    .filter((r): r is RequestState => Boolean(r) && !r.completed)

  const recentlyDone = requestOrder
    .map((id) => requests[id])
    .filter((r): r is RequestState => Boolean(r) && r.completed)
    .slice(-4)

  const mainBlocked = active.some((r) => r.blocking)

  const byLane = (lane: Lane) =>
    active.filter((r) => r.lane === lane)

  return (
    <section
      className={[
        'architecture-stage',
        mainBlocked ? 'is-blocked' : '',
        transitionFlash ? `flash-${transitionFlash}` : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Runtime architecture"
    >
      <div className="stage-header">
        <h2>Runtime stage</h2>
        <p>Request tokens move lanes as each stage happens.</p>
      </div>

      <div className="lanes">
        {LANES.map((lane) => {
          const tokens = byLane(lane.id)
          return (
            <div
              key={lane.id}
              className={[
                'lane',
                `lane-${lane.id}`,
                mainBlocked && lane.id !== 'main' ? 'dimmed' : '',
                mainBlocked && lane.id === 'main' ? 'blocked-lane' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="lane-meta">
                <span className="lane-title">{lane.title}</span>
                <span className="lane-hint">{lane.hint}</span>
                {mainBlocked && lane.id === 'main' && (
                  <span className="blocked-badge">BLOCKED</span>
                )}
              </div>
              <div className="lane-track">
                {tokens.length === 0 && (
                  <span className="lane-empty">Idle</span>
                )}
                {tokens.map((r) => (
                  <Token
                    key={r.requestId}
                    request={r}
                    selected={selectedRequestId === r.requestId}
                    onSelect={() => selectRequest(r.requestId)}
                  />
                ))}
              </div>
              {lane.id === 'main' && (
                <div className="lane-flow-arrow arrow-down" aria-hidden>
                  <span />
                </div>
              )}
              {lane.id === 'libuv' && (
                <div className="lane-flow-arrow arrow-down" aria-hidden>
                  <span />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {recentlyDone.length > 0 && (
        <div className="done-strip">
          <span className="done-label">Completed</span>
          <div className="done-tokens">
            {recentlyDone.map((r) => (
              <Token
                key={r.requestId}
                request={r}
                selected={selectedRequestId === r.requestId}
                onSelect={() => selectRequest(r.requestId)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
