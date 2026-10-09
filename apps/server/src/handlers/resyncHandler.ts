import { ResyncRequestSchema } from '@collab/shared';
import type { Socket } from 'socket.io';
import type { RoomManager } from '../rooms/RoomManager.js';
import type { SocketContext } from './joinHandler.js';

export function registerResyncHandler(
  socket: Socket,
  roomManager: RoomManager,
  ctx: SocketContext,
): void {
  socket.on('resync:request', (rawPayload: unknown) => {
    if (!ctx.boardId) return;

    const parsed = ResyncRequestSchema.safeParse(rawPayload);
    if (!parsed.success) return;

    const room = roomManager.getRoom(ctx.boardId);
    if (!room) return;

    const missed = room.getOpsSince(parsed.data.lastSeq);
    if (missed === null) {
      socket.emit('room:state', {
        boardId: room.id,
        title: room.title,
        scene: room.scene,
        users: room.getUsersRecord(),
        serverSeq: room.serverSeq,
      });
      return;
    }

    socket.emit('resync:ops', {
      entries: missed,
      serverSeq: room.serverSeq,
    });
  });
}
