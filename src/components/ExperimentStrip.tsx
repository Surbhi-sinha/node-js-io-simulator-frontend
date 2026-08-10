import { usePlaygroundStore } from '../store/playgroundStore'

const HINTS = {
  sync: 'Main thread will stay busy until file + CPU finish.',
  async: 'Main thread returns quickly; work continues in libuv.',
  burst: 'Watch lag and whether later requests get stuck behind sync.',
} as const

export function ExperimentStrip() {
  const mode = usePlaygroundStore((s) => s.mode)
  const burstSize = usePlaygroundStore((s) => s.burstSize)
  const busy = usePlaygroundStore((s) => s.busy)
  const coachStep = usePlaygroundStore((s) => s.coachStep)
  const coachVisible = usePlaygroundStore((s) => s.coachVisible)
  const error = usePlaygroundStore((s) => s.error)
  const setMode = usePlaygroundStore((s) => s.setMode)
  const setBurstSize = usePlaygroundStore((s) => s.setBurstSize)
  const runSync = usePlaygroundStore((s) => s.runSync)
  const runAsync = usePlaygroundStore((s) => s.runAsync)
  const runBurst = usePlaygroundStore((s) => s.runBurst)

  return (
    <section className="experiment-strip" aria-label="Experiment controls">
      <div className="experiment-actions">
        <button
          type="button"
          className={`exp-btn sync ${mode === 'sync' ? 'active' : ''} ${coachVisible && coachStep === 0 ? 'coach-target' : ''}`}
          onClick={() => {
            setMode('sync')
            void runSync()
          }}
          disabled={busy}
        >
          <span className="exp-btn-label">Run Sync</span>
          <span className="exp-btn-sub">Blocking I/O + CPU</span>
        </button>

        <button
          type="button"
          className={`exp-btn async ${mode === 'async' ? 'active' : ''} ${coachVisible && coachStep === 1 ? 'coach-target' : ''}`}
          onClick={() => {
            setMode('async')
            void runAsync()
          }}
          disabled={busy}
        >
          <span className="exp-btn-label">Run Async</span>
          <span className="exp-btn-sub">Non-blocking I/O</span>
        </button>

        <button
          type="button"
          className={`exp-btn burst ${mode === 'burst' ? 'active' : ''} ${coachVisible && coachStep === 2 ? 'coach-target' : ''}`}
          onClick={() => void runBurst()}
          disabled={busy}
        >
          <span className="exp-btn-label">Burst ×{burstSize}</span>
          <span className="exp-btn-sub">Concurrent load</span>
        </button>

        <div className="burst-size" role="group" aria-label="Burst size">
          {[1, 5, 10].map((n) => (
            <button
              key={n}
              type="button"
              className={burstSize === n ? 'on' : ''}
              onClick={() => setBurstSize(n)}
              disabled={busy}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <p className="mode-hint">{HINTS[mode]}</p>
      {error && <p className="error-line">{error}</p>}
    </section>
  )
}
