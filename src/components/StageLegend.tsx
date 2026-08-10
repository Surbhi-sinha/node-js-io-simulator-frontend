export function StageLegend() {
  return (
    <div className="stage-legend">
      <span className="legend-item">
        <span className="swatch actual" /> Actual event
      </span>
      <span className="legend-item">
        <span className="swatch simulated" /> Simulated stage
      </span>
      <span className="legend-item">
        <span className="swatch sync" /> Sync request
      </span>
      <span className="legend-item">
        <span className="swatch async" /> Async request
      </span>
      <span className="legend-item">
        <span className="swatch main" /> Main thread
      </span>
      <span className="legend-item">
        <span className="swatch libuv" /> Libuv
      </span>
      <span className="legend-item">
        <span className="swatch callback" /> Callback queue
      </span>
    </div>
  )
}
