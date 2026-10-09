import { OpSubmitSchema } from '@collab/shared';
import type { Socket } from 'socket.io';
import type { SocketRateLimiter } from '../middleware/rateLimit.js';
import type { SnapshotWorker } from '../persistence/snapshotWorker.js';
import type { RoomManager } from '../rooms/RoomManager.js';
import type { SocketContext } from './joinHandler.js';

export function registerOpHandler(
  socket: Socket,
  roomManager: RoomManager,
  snapshotWorker: SnapshotWorker,
  rateLimiter: SocketRateLimiter,
  ctx: SocketContext,
): void {
  socket.on('op:submit', (rawPayload: unknown) => {
    if (!ctx.boardId || !ctx.userId) {
      socket.emit('error:unauthorized', { message: 'Join a room before submitting ops' });
      return;
    }

    if (!rateLimiter.allow(socket.id)) {
      socket.emit('error:ratelimit', { message: 'Too many operations per second' });
      return;
    }

    const parsed = OpSubmitSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('error:validation', {
        event: 'op:submit',
        issues: parsed.error.issues,
      });
      return;
    }

    const room = roomManager.getRoom(ctx.boardId);
    if (!room) return;

    const { opId, ops } = parsed.data;
    const { appliedOps, serverSeq } = room.applyClientOps(ops, ctx.userId);

    socket.emit('op:ack', { opId, serverSeq });

    if (appliedOps.length > 0) {
      socket.to(ctx.boardId).emit('op:broadcast', {
        ops: appliedOps,
        userId: ctx.userId,
        serverSeq,
        opId,
      });
      snapshotWorker.schedule(room);
    }
  });
}
