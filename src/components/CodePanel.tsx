import { useMemo } from 'react'
import { usePlaygroundStore } from '../store/playgroundStore'
import {
  ASYNC_SNIPPET,
  SYNC_SNIPPET,
  isLineActive,
  snippetForType,
  type CodeSnippet,
} from '../lib/codeSnippets'
import { shortRequestId } from '../lib/stages'
import type { RequestType } from '../api/types'

function CodeBlock({
  snippet,
  activeStage,
  focus,
  dimmed,
}: {
  snippet: CodeSnippet
  activeStage: string | null
  focus: boolean
  dimmed: boolean
}) {
  return (
    <div
      className={[
        'code-block',
        snippet.type,
        focus ? 'focused' : '',
        dimmed ? 'dimmed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="code-block-header">
        <div>
          <p className="code-block-title">{snippet.title}</p>
          <p className="code-block-sub">{snippet.subtitle}</p>
        </div>
        <span className="code-file">{snippet.fileLabel}</span>
      </div>

      <pre className="code-pre" aria-label={`${snippet.title} source`}>
        {snippet.lines.map((line, index) => {
          const active = focus && isLineActive(line, activeStage)
          return (
            <div
              key={line.id}
              className={[
                'code-line',
                `nature-${line.nature}`,
                active ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="code-gutter" aria-hidden>
                {index + 1}
              </span>
              <span className="code-text">{line.text}</span>
              {line.nature !== 'neutral' && (
                <span className={`code-tag ${line.nature}`}>
                  {line.nature === 'blocking' ? 'blocking' : 'non-blocking'}
                </span>
              )}
              {active && line.note && (
                <span className="code-note">{line.note}</span>
              )}
            </div>
          )
        })}
      </pre>
    </div>
  )
}

export function CodePanel() {
  const mode = usePlaygroundStore((s) => s.mode)
  const selectedRequestId = usePlaygroundStore((s) => s.selectedRequestId)
  const requests = usePlaygroundStore((s) => s.requests)
  const requestOrder = usePlaygroundStore((s) => s.requestOrder)

  const selected = selectedRequestId ? requests[selectedRequestId] : null

  const activeRequest = useMemo(() => {
    if (selected && !selected.completed) return selected
    const running = [...requestOrder]
      .reverse()
      .map((id) => requests[id])
      .find((r) => r && !r.completed)
    return running ?? selected ?? null
  }, [selected, requestOrder, requests])

  const focusType: RequestType | null = activeRequest?.type
    ?? (mode === 'async' ? 'async' : mode === 'sync' || mode === 'burst' ? 'sync' : null)

  const activeStage = activeRequest?.currentStage ?? null
  const comparing = !activeRequest

  return (
    <section className="code-panel" aria-label="Blocking vs non-blocking code">
      <div className="code-panel-header">
        <div>
          <h2>Live code</h2>
          <p>
            {activeRequest
              ? `Highlighting what ${shortRequestId(activeRequest.requestId)} is executing now.`
              : 'Compare the real sync vs async handlers. Run a request to watch lines light up.'}
          </p>
        </div>
        {activeRequest && (
          <span className={`code-live-pill ${activeRequest.type}`}>
            {activeRequest.type.toUpperCase()} · {activeRequest.currentStage}
          </span>
        )}
      </div>

      <div className={`code-columns ${comparing ? 'compare' : 'single'}`}>
        {comparing ? (
          <>
            <CodeBlock
              snippet={SYNC_SNIPPET}
              activeStage={null}
              focus={false}
              dimmed={false}
            />
            <CodeBlock
              snippet={ASYNC_SNIPPET}
              activeStage={null}
              focus={false}
              dimmed={false}
            />
          </>
        ) : (
          <CodeBlock
            snippet={snippetForType(focusType ?? 'sync')}
            activeStage={activeStage}
            focus
            dimmed={false}
          />
        )}
      </div>
    </section>
  )
}
