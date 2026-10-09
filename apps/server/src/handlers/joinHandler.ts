import { RoomJoinSchema } from '@collab/shared';
import type { Socket } from 'socket.io';
import type { RoomManager } from '../rooms/RoomManager.js';

export interface SocketContext {
  boardId: string | null;
  userId: string | null;
}

export function registerJoinHandler(
  socket: Socket,
  roomManager: RoomManager,
  ctx: SocketContext,
): void {
  socket.on('room:join', async (rawPayload: unknown) => {
    const parsed = RoomJoinSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('error:validation', {
        event: 'room:join',
        issues: parsed.error.issues,
      });
      return;
    }

    const { boardId, user } = parsed.data;

    // Leave previous room if rejoining
    if (ctx.boardId && ctx.boardId !== boardId) {
      const prevRoom = roomManager.getRoom(ctx.boardId);
      if (prevRoom) {
        prevRoom.users.delete(socket.id);
        socket.to(ctx.boardId).emit('presence:leave', { userId: ctx.userId });
      }
      await socket.leave(ctx.boardId);
    }

    const room = await roomManager.getOrCreateRoom(boardId);
    ctx.boardId = boardId;
    ctx.userId = user.userId;

    room.users.set(socket.id, {
      userId: user.userId,
      name: user.name,
      color: user.color,
      cursor: null,
      selectedIds: [],
    });

    await socket.join(boardId);

    socket.emit('room:state', {
      boardId: room.id,
      title: room.title,
      scene: room.scene,
      users: room.getUsersRecord(),
      serverSeq: room.serverSeq,
    });

    socket.to(boardId).emit('presence:join', {
      user: room.users.get(socket.id),
    });
  });

  socket.on('disconnect', () => {
    if (!ctx.boardId) return;
    const room = roomManager.getRoom(ctx.boardId);
    if (!room) return;

    const leaving = room.users.get(socket.id);
    room.users.delete(socket.id);
    room.lastActivityAt = Date.now();

    if (leaving) {
      socket.to(ctx.boardId).emit('presence:leave', { userId: leaving.userId });
    }
  });
}
