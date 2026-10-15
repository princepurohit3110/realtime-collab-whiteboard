# Architecture

## Overview

`realtime-collab-whiteboard` is a TypeScript monorepo organized into three workspaces:

- `packages/shared`: Shared element types, discriminated union `Op` types, Zod validation schemas, fractional indexing (`generateKeyBetween`), and the pure `applyOp()` / `applyOps()` state reducer.
- `apps/server`: Node.js + Express + Socket.IO server managing in-memory rooms, operation validation, sequence ordering, volatile cursor relay, rate limiting, and debounced PostgreSQL persistence via Prisma.
- `apps/web`: Next.js (App Router) + React + `react-konva` + Zustand client with layered rendering, tool state machines, optimistic updates, offline op queue, and per-user undo/redo.

## Data Flow & Real-Time Sync

1. **Optimistic Local Apply**: A user interacts with a tool (`SelectTool`, `ShapeTool`, `FreehandTool`, `EraserTool`). On commit (or throttled drag updates), `syncEngine.submitOps()` applies the ops locally via `applyOps()` in `packages/shared` and pushes `{ forward, inverse }` onto the user's `historyStore`.
2. **Submission & Validation**: `syncEngine` enqueues the operation batch in `OpQueue` and emits `op:submit { opId, ops, baseSeq }`.
3. **Server Authority**: `opHandler` validates the payload with `OpSubmitSchema` (Zod), enforces per-socket rate limits (`60 ops/sec`), runs `applyOps()` on the room's in-memory scene, increments `serverSeq`, and appends to the room's 1000-op ring buffer.
4. **Ack & Broadcast**: The server emits `op:ack` to the sender and `op:broadcast` to all other sockets in the room.
5. **Persistence**: `SnapshotWorker` marks the room dirty and debounces a `2000ms` upsert of the JSONB scene snapshot to PostgreSQL via Prisma, flushing all dirty rooms on graceful shutdown.

## Conflict Resolution

- **Property-level merge**: `update` ops merge only the changed fields rather than overwriting the entire element.
- **Tombstones**: `delete` ops set `isDeleted = true` rather than removing the key, ensuring late updates to deleted elements are ignored.
- **Per-user Undo/Redo**: Undo submits inverse operations as *new* forward ops; if a target element was deleted by another user, the inverse op is skipped silently.

## Client Rendering Layers

| Layer | Purpose | Redraw Trigger |
| --- | --- | --- |
| `GridLayer` | Infinite dot grid | Pan / zoom changes |
| Elements `Layer` | Viewport-culled shapes | Element state changes |
| `SelectionLayer` | Konva `Transformer` & marquee box | Selection / drag |
| `CursorsLayer` | Remote user cursors & labels | Throttled 50ms presence updates |
