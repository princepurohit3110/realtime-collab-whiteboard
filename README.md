# Real-Time Collaborative Whiteboard

A lightweight Excalidraw / Figma-inspired collaborative whiteboard and diagramming tool built with Next.js, TypeScript, Konva.js, Zustand, Socket.IO, and PostgreSQL.

## Features

- **Infinite Canvas**: Smooth pan (`Space + Drag` or middle mouse) and cursor-centered zoom (mouse wheel).
- **Drawing & Diagramming Tools**: Select (`V`), Pan (`H`), Rectangle (`R`), Ellipse (`O`), Line (`L`), Arrow (`A`), Freehand Pen (`P` with Ramer–Douglas–Peucker simplification), Text (`T`), Sticky Note (`N`), and Eraser (`E`).
- **Transforms & Styling**: Multi-select (Shift-click & marquee box), move, resize, rotate via Konva `Transformer`, z-index reordering (fractional indexing), and stroke/fill/width/opacity controls.
- **Real-Time Multi-User Sync**: Optimistic local updates, server-authoritative sequencing, property-level merge, tombstone deletes, and automatic reconnect resync.
- **Live Cursors & Presence**: Ephemeral volatile cursor broadcasts throttled at 50ms on an isolated Konva layer.
- **Per-User Undo / Redo**: `Ctrl+Z` / `Ctrl+Shift+Z` undoes only your own edits without reverting teammates.
- **Persistence & Export**: Debounced PostgreSQL snapshots via Prisma (with automatic in-memory fallback when no DB is attached) plus PNG and SVG export.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Monorepo | npm workspaces (`apps/web`, `apps/server`, `packages/shared`) |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Canvas | `react-konva` / Konva.js |
| State | Zustand + Immer |
| Real-time | Socket.IO |
| Backend | Node.js, Express, TypeScript |
| Validation | Zod (shared schemas) |
| Database | PostgreSQL + Prisma |
| Testing | Vitest, Playwright |

## Project Structure

```text
realtime-collab-whiteboard/
├── apps/
│   ├── web/            # Next.js client, Konva layers, tools, Zustand stores, sync engine
│   └── server/         # Express + Socket.IO server, room manager, Prisma snapshot worker
├── packages/
│   └── shared/         # Shared TypeScript types, Zod schemas, fractional indexing, applyOp()
├── docs/               # Architecture documentation
├── e2e/                # Playwright multi-browser sync tests
└── docker-compose.yml  # Local PostgreSQL service
```

## Getting Started

```bash
git clone https://github.com/princepurohit3110/realtime-collab-whiteboard.git
cd realtime-collab-whiteboard
npm install
cp .env.example .env
```

Optional: start PostgreSQL for persistent boards:

```bash
docker compose up -d
npm run db:generate
npm run db:push
```

Run the shared watcher, Socket.IO server (`:4000`), and Next.js client (`:3000`):

```bash
npm run dev
```

Open `http://localhost:3000` in two browser windows and share the `/board/<id>` link to test live collaboration.

## Testing

```bash
npm run typecheck
npm test
```

## Deployment

- **Web (`apps/web`)**: Deploy to Vercel and set `NEXT_PUBLIC_WS_URL` to your backend URL.
- **Server (`apps/server`)**: Deploy to Render, Railway, or Fly.io (persistent WebSocket support required) with `DATABASE_URL` and `CORS_ORIGIN`.
- **Database**: Neon or Supabase PostgreSQL.

## Roadmap

- [ ] User authentication & board permissions (view / edit)
- [ ] Image upload support
- [ ] Comments & version history
- [ ] Mobile touch gestures

## License

MIT
