import { usePlaygroundStore } from '../store/playgroundStore'

const STEPS = [
  {
    title: '1 · Run Sync',
    body: 'Fire a blocking request. Watch the token hold the Main Thread and the lag gauge climb.',
  },
  {
    title: '2 · Run Async',
    body: 'Same kind of I/O — but the token leaves for Libuv, then returns via the Callback Queue.',
  },
  {
    title: '3 · Burst Sync',
    body: 'Fire several sync requests together. Tokens stack on Main Thread while the event loop stalls.',
  },
] as const

export function CoachMarks() {
  const visible = usePlaygroundStore((s) => s.coachVisible)
  const step = usePlaygroundStore((s) => s.coachStep)
  const dismissCoach = usePlaygroundStore((s) => s.dismissCoach)

  if (!visible || step > 2) return null

  const current = STEPS[step as 0 | 1 | 2]
  if (!current) return null

  return (
    <div className="coach-marks" role="dialog" aria-label="Getting started">
      <div className="coach-card">
        <p className="coach-kicker">First run</p>
        <h3>{current.title}</h3>
        <p>{current.body}</p>
        <div className="coach-actions">
          <button type="button" className="ghost" onClick={dismissCoach}>
            Skip
          </button>
          <span className="coach-progress">
            {step + 1} / {STEPS.length}
          </span>
        </div>
      </div>
    </div>
  )
}
