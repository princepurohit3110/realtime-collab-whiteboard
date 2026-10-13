import type { Scene } from '@collab/shared';
import { getPrisma, markDbUnavailable } from '../persistence/prisma.js';
import type { SnapshotWorker } from '../persistence/snapshotWorker.js';
import { Room } from './Room.js';

const EMPTY_ROOM_TTL_MS = 5 * 60 * 1000; // 5 minutes
const EVICTION_INTERVAL_MS = 60 * 1000;

export class RoomManager {
  private rooms = new Map<string, Room>();
  private evictionTimer: NodeJS.Timeout | null = null;
  private readonly snapshotWorker: SnapshotWorker;

  constructor(snapshotWorker: SnapshotWorker) {
    this.snapshotWorker = snapshotWorker;
  }

  startEvictionLoop(): void {
    if (this.evictionTimer) return;
    this.evictionTimer = setInterval(() => {
      void this.evictStaleRooms();
    }, EVICTION_INTERVAL_MS);
  }

  stopEvictionLoop(): void {
    if (this.evictionTimer) {
      clearInterval(this.evictionTimer);
      this.evictionTimer = null;
    }
  }

  async getOrCreateRoom(boardId: string): Promise<Room> {
    const existing = this.rooms.get(boardId);
    if (existing) {
      existing.lastActivityAt = Date.now();
      return existing;
    }

    let title = 'Untitled Board';
    let scene: Scene = { elements: {} };
    let serverSeq = 0;

    const prisma = getPrisma();
    if (prisma) {
      try {
        const board = await prisma.board.findUnique({ where: { id: boardId } });
        if (board) {
          title = board.title;
          scene = board.scene as unknown as Scene;
          serverSeq = board.serverSeq;
        }
      } catch (err) {
        markDbUnavailable(err);
      }
    }

    const room = new Room(boardId, { title, scene, serverSeq });
    this.rooms.set(boardId, room);
    return room;
  }

  getRoom(boardId: string): Room | undefined {
    return this.rooms.get(boardId);
  }

  getAllRooms(): Iterable<Room> {
    return this.rooms.values();
  }

  private async evictStaleRooms(): Promise<void> {
    const now = Date.now();
    for (const [id, room] of this.rooms.entries()) {
      if (room.users.size === 0 && now - room.lastActivityAt > EMPTY_ROOM_TTL_MS) {
        await this.snapshotWorker.flushRoom(room);
        this.rooms.delete(id);
      }
    }
  }
}
