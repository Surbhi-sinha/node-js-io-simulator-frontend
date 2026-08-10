import { useEffect } from 'react'
import { usePlaygroundStore } from './store/playgroundStore'
import { TopBar } from './components/TopBar'
import { ExperimentStrip } from './components/ExperimentStrip'
import { ArchitectureStage } from './components/ArchitectureStage'
import { InsightRail } from './components/InsightRail'
import { EvidenceStrip } from './components/EvidenceStrip'
import { CoachMarks } from './components/CoachMarks'
import { CodePanel } from './components/CodePanel'

export default function App() {
  const connect = usePlaygroundStore((s) => s.connect)
  const startMetricsPolling = usePlaygroundStore((s) => s.startMetricsPolling)

  useEffect(() => {
    const stopEvents = connect()
    const stopMetrics = startMetricsPolling()
    return () => {
      stopEvents()
      stopMetrics()
    }
  }, [connect, startMetricsPolling])

  return (
    <div className="app-shell">
      <div className="atmosphere" aria-hidden />
      <TopBar />
      <ExperimentStrip />
      <main className="playground-grid">
        <div className="stage-column">
          <ArchitectureStage />
          <CodePanel />
        </div>
        <InsightRail />
      </main>
      <EvidenceStrip />
      <CoachMarks />
    </div>
  )
}
