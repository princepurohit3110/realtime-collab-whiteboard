import {
  applyOps,
  type Op,
  type PresenceUser,
  type Scene,
} from '@collab/shared';

export interface OpLogEntry {
  seq: number;
  ops: Op[];
  userId: string;
}

export class Room {
  readonly id: string;
  title: string;
  scene: Scene;
  serverSeq: number;
  readonly users = new Map<string, PresenceUser>();
  readonly opLog: OpLogEntry[] = [];
  dirty = false;
  lastActivityAt = Date.now();

  private readonly maxOpLogSize: number;

  constructor(
    id: string,
    options?: {
      title?: string;
      scene?: Scene;
      serverSeq?: number;
      maxOpLogSize?: number;
    },
  ) {
    this.id = id;
    this.title = options?.title ?? 'Untitled Board';
    this.scene = options?.scene ?? { elements: {} };
    this.serverSeq = options?.serverSeq ?? 0;
    this.maxOpLogSize = options?.maxOpLogSize ?? 1000;
  }

  applyClientOps(
    ops: Op[],
    userId: string,
  ): { appliedOps: Op[]; serverSeq: number } {
    this.lastActivityAt = Date.now();
    const result = applyOps(this.scene, ops, {
      userId,
      timestamp: Date.now(),
    });

    this.scene = result.scene;

    if (result.appliedOps.length > 0) {
      this.serverSeq += 1;
      this.opLog.push({
        seq: this.serverSeq,
        ops: result.appliedOps,
        userId,
      });
      if (this.opLog.length > this.maxOpLogSize) {
        this.opLog.shift();
      }
    }

    return {
      appliedOps: result.appliedOps,
      serverSeq: this.serverSeq,
    };
  }

  getOpsSince(lastSeq: number): OpLogEntry[] | null {
    if (lastSeq === this.serverSeq) {
      return [];
    }
    if (lastSeq > this.serverSeq) {
      return null;
    }

    const first = this.opLog[0];
    if (!first) {
      // No ops in buffer; if lastSeq < serverSeq, client needs full resync
      return null;
    }

    if (lastSeq < first.seq - 1) {
      // Gap is larger than ring buffer
      return null;
    }

    return this.opLog.filter((entry) => entry.seq > lastSeq);
  }

  getUsersRecord(): Record<string, PresenceUser> {
    const record: Record<string, PresenceUser> = {};
    for (const user of this.users.values()) {
      record[user.userId] = user;
    }
    return record;
  }
}
