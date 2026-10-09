import { PresenceUpdateSchema } from '@collab/shared';
import type { Socket } from 'socket.io';
import type { RoomManager } from '../rooms/RoomManager.js';
import type { SocketContext } from './joinHandler.js';

export function registerPresenceHandler(
  socket: Socket,
  roomManager: RoomManager,
  ctx: SocketContext,
): void {
  socket.on('presence:update', (rawPayload: unknown) => {
    if (!ctx.boardId || !ctx.userId) return;

    const parsed = PresenceUpdateSchema.safeParse(rawPayload);
    if (!parsed.success) return;

    const room = roomManager.getRoom(ctx.boardId);
    if (!room) return;

    const existing = room.users.get(socket.id);
    if (existing) {
      existing.cursor = parsed.data.cursor;
      existing.selectedIds = parsed.data.selectedIds;
    }

    socket.volatile.to(ctx.boardId).emit('presence:update', {
      userId: ctx.userId,
      cursor: parsed.data.cursor,
      selectedIds: parsed.data.selectedIds,
    });
  });
}
