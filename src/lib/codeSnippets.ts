import type { RequestType } from '../api/types'

export type CodeNature = 'blocking' | 'nonblocking' | 'neutral'

export interface CodeLine {
  id: string
  text: string
  /** Stages that light up this line while running */
  stages: string[]
  nature: CodeNature
  note?: string
}

export interface CodeSnippet {
  type: RequestType
  title: string
  subtitle: string
  fileLabel: string
  lines: CodeLine[]
}

/** Simplified excerpts matching what the backend actually runs */
export const SYNC_SNIPPET: CodeSnippet = {
  type: 'sync',
  title: 'Blocking path',
  subtitle: 'Main thread waits for I/O and CPU before responding',
  fileLabel: 'syncSimulation.js',
  lines: [
    {
      id: 's-recv',
      text: '// HTTP request received on main thread',
      stages: ['received', 'queued', 'main_thread_start'],
      nature: 'neutral',
    },
    {
      id: 's-read',
      text: 'fs.readFileSync("./large-file.txt");',
      stages: ['file_read_start', 'file_read_complete'],
      nature: 'blocking',
      note: 'Blocks the event loop until the file is fully read',
    },
    {
      id: 's-cpu',
      text: 'for (let i = 0; i < 700_000_000; i++) {',
      stages: ['cpu_processing_start', 'cpu_processing_complete'],
      nature: 'blocking',
      note: 'Heavy CPU work on the main thread — nothing else can run',
    },
    {
      id: 's-cpu2',
      text: '  total += i;',
      stages: ['cpu_processing_start', 'cpu_processing_complete'],
      nature: 'blocking',
    },
    {
      id: 's-cpu3',
      text: '}',
      stages: ['cpu_processing_start', 'cpu_processing_complete'],
      nature: 'blocking',
    },
    {
      id: 's-res',
      text: 'res.json({ requestId, type: "sync", duration });',
      stages: ['main_thread_end', 'response_sent', 'completed'],
      nature: 'neutral',
    },
  ],
}

export const ASYNC_SNIPPET: CodeSnippet = {
  type: 'async',
  title: 'Non-blocking path',
  subtitle: 'Main thread delegates I/O to libuv, then continues',
  fileLabel: 'asyncSimulation.js',
  lines: [
    {
      id: 'a-recv',
      text: '// HTTP request received on main thread',
      stages: ['received', 'queued', 'main_thread_start'],
      nature: 'neutral',
    },
    {
      id: 'a-read',
      text: 'fs.readFile("./large-file.txt", (err, data) => {',
      stages: ['delegated_to_libuv', 'worker_started', 'worker_processing', 'worker_completed'],
      nature: 'nonblocking',
      note: 'Returns immediately — libuv workers do the I/O off-thread',
    },
    {
      id: 'a-cb1',
      text: '  // callback runs later on the main thread',
      stages: ['callback_queued', 'callback_executing'],
      nature: 'nonblocking',
      note: 'Queued until the event loop is free, then executes briefly',
    },
    {
      id: 'a-cb2',
      text: '  res.json({ requestId, type: "async", duration });',
      stages: ['callback_executing', 'main_thread_end', 'response_sent', 'completed'],
      nature: 'neutral',
    },
    {
      id: 'a-end',
      text: '});',
      stages: ['completed'],
      nature: 'neutral',
    },
  ],
}

export function snippetForType(type: RequestType): CodeSnippet {
  return type === 'sync' ? SYNC_SNIPPET : ASYNC_SNIPPET
}

export function isLineActive(line: CodeLine, stage: string | null): boolean {
  if (!stage) return false
  return line.stages.includes(stage)
}
