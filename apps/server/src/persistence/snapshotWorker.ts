import type { Room } from '../rooms/Room.js';
import { getPrisma, markDbUnavailable } from './prisma.js';

export class SnapshotWorker {
  private timers = new Map<string, NodeJS.Timeout>();
  private readonly debounceMs: number;

  constructor(debounceMs = 2000) {
    this.debounceMs = debounceMs;
  }

  schedule(room: Room): void {
    room.dirty = true;
    const existing = this.timers.get(room.id);
    if (existing) {
      clearTimeout(existing);
    }

    const timer = setTimeout(() => {
      this.timers.delete(room.id);
      void this.flushRoom(room);
    }, this.debounceMs);

    this.timers.set(room.id, timer);
  }

  async flushRoom(room: Room): Promise<void> {
    if (!room.dirty) return;

    const prisma = getPrisma();
    if (!prisma) {
      room.dirty = false;
      return;
    }

    try {
      const sceneJson = JSON.parse(JSON.stringify(room.scene));
      await prisma.board.upsert({
        where: { id: room.id },
        create: {
          id: room.id,
          title: room.title,
          scene: sceneJson,
          serverSeq: room.serverSeq,
        },
        update: {
          title: room.title,
          scene: sceneJson,
          serverSeq: room.serverSeq,
        },
      });
      room.dirty = false;
    } catch (err) {
      markDbUnavailable(err);
    }
  }

  async flushAll(rooms: Iterable<Room>): Promise<void> {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();

    const tasks: Promise<void>[] = [];
    for (const room of rooms) {
      if (room.dirty) {
        tasks.push(this.flushRoom(room));
      }
    }
    await Promise.all(tasks);
  }
}
