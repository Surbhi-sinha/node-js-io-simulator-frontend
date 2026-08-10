import { usePlaygroundStore } from '../store/playgroundStore'

export function TopBar() {
  const connection = usePlaygroundStore((s) => s.connection)

  return (
    <header className="top-bar">
      <div className="brand-block">
        <p className="brand-name">Async I/O Playground</p>
        <p className="brand-tagline">Watch Node.js sync vs async in motion</p>
      </div>
      <div className={`conn-pill conn-${connection}`} role="status">
        <span className="conn-dot" aria-hidden />
        {connection === 'connected' && 'Live'}
        {connection === 'connecting' && 'Connecting…'}
        {connection === 'disconnected' && 'Disconnected'}
      </div>
    </header>
  )
}
