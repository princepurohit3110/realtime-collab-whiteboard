import type { Op } from '@collab/shared';

export interface QueuedOp {
  opId: string;
  ops: Op[];
  baseSeq: number;
  createdAt: number;
}

export class OpQueue {
  private queue: QueuedOp[] = [];

  enqueue(entry: QueuedOp): void {
    this.queue.push(entry);
  }

  ack(opId: string): void {
    this.queue = this.queue.filter((item) => item.opId !== opId);
  }

  getPending(): QueuedOp[] {
    return [...this.queue];
  }

  clear(): void {
    this.queue = [];
  }

  get size(): number {
    return this.queue.length;
  }
}
