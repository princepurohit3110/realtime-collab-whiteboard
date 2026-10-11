import 'dotenv/config';
import http from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { registerJoinHandler, type SocketContext } from './handlers/joinHandler.js';
import { registerOpHandler } from './handlers/opHandler.js';
import { registerPresenceHandler } from './handlers/presenceHandler.js';
import { registerResyncHandler } from './handlers/resyncHandler.js';
import { SocketRateLimiter } from './middleware/rateLimit.js';
import { disconnectPrisma } from './persistence/prisma.js';
import { SnapshotWorker } from './persistence/snapshotWorker.js';
import { RoomManager } from './rooms/RoomManager.js';

export interface WhiteboardServerOptions {
  corsOrigin?: string;
}

export function createWhiteboardServer(options: WhiteboardServerOptions = {}) {
  const corsOrigin =
    options.corsOrigin ?? process.env.CORS_ORIGIN ?? 'http://localhost:3000';

  const app = express();
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
    },
    maxHttpBufferSize: 1e6, // 1 MB payload cap
  });

  const snapshotWorker = new SnapshotWorker(2000);
  const roomManager = new RoomManager(snapshotWorker);
  const rateLimiter = new SocketRateLimiter(60);

  roomManager.startEvictionLoop();

  io.on('connection', (socket) => {
    const ctx: SocketContext = { boardId: null, userId: null };

    registerJoinHandler(socket, roomManager, ctx);
    registerOpHandler(socket, roomManager, snapshotWorker, rateLimiter, ctx);
    registerPresenceHandler(socket, roomManager, ctx);
    registerResyncHandler(socket, roomManager, ctx);

    socket.on('disconnect', () => {
      rateLimiter.remove(socket.id);
    });
  });

  async function close(): Promise<void> {
    roomManager.stopEvictionLoop();
    await snapshotWorker.flushAll(roomManager.getAllRooms());
    await new Promise<void>((resolve) => io.close(() => resolve()));
    await disconnectPrisma();
  }

  return { app, httpServer, io, roomManager, snapshotWorker, close };
}

const isMain =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isMain) {
  const port = Number(process.env.PORT ?? 4000);
  const server = createWhiteboardServer();

  server.httpServer.listen(port, () => {
    console.log(`[server] Whiteboard Socket.IO server listening on :${port}`);
  });

  const shutdown = async () => {
    console.log('[server] Flushing snapshots and shutting down...');
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}
