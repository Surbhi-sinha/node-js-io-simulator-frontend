import { usePlaygroundStore } from '../store/playgroundStore'
import { LogStream } from './LogStream'
import { RequestTimeline } from './RequestTimeline'
import { StageLegend } from './StageLegend'

export function EvidenceStrip() {
  const tab = usePlaygroundStore((s) => s.evidenceTab)
  const setEvidenceTab = usePlaygroundStore((s) => s.setEvidenceTab)

  return (
    <section className="evidence-strip" aria-label="Evidence">
      <div className="evidence-header">
        <div className="evidence-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'timeline'}
            className={tab === 'timeline' ? 'on' : ''}
            onClick={() => setEvidenceTab('timeline')}
          >
            Timeline
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'logs'}
            className={tab === 'logs' ? 'on' : ''}
            onClick={() => setEvidenceTab('logs')}
          >
            Logs
          </button>
        </div>
        <StageLegend />
      </div>
      <div className="evidence-body" role="tabpanel">
        {tab === 'timeline' ? <RequestTimeline /> : <LogStream />}
      </div>
    </section>
  )
}
