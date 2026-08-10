# Async I/O Playground (Frontend)

Visual playground for the Node.js I/O simulator. Fire sync/async workloads and watch request tokens move through Main Thread → Libuv → Callback Queue while event-loop lag updates live.

## Prerequisites

- Backend running at `http://localhost:3000` ([node-js-io-simulator](../node-js-io-simulator))
- Node.js 20+

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` to the backend.

## Scripts

- `npm run dev` — local playground
- `npm run build` — production build
- `npm run preview` — preview production build
