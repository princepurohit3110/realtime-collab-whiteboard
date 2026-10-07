import type { AddressInfo } from 'node:net';
import type { BaseElement, RoomStatePayload } from '@collab/shared';
import { io as ioc, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createWhiteboardServer } from '../index.js';

function waitForEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve) => {
    socket.once(event, (data: T) => resolve(data));
  });
}

describe('Socket.IO room sync integration', () => {
  let port = 0;
  let closeServer: () => Promise<void>;

  beforeAll(async () => {
    const server = createWhiteboardServer({ corsOrigin: '*' });
    closeServer = server.close;
    await new Promise<void>((resolve) => {
      server.httpServer.listen(0, () => {
        port = (server.httpServer.address() as AddressInfo).port;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await closeServer();
  });

  it('broadcasts ops between two clients in the same board room', async () => {
    const url = `http://localhost:${port}`;
    const c1 = ioc(url, { transports: ['websocket'] });
    const c2 = ioc(url, { transports: ['websocket'] });

    const s1Promise = waitForEvent<RoomStatePayload>(c1, 'room:state');
    const s2Promise = waitForEvent<RoomStatePayload>(c2, 'room:state');

    c1.emit('room:join', {
      boardId: 'test-board-1',
      user: { userId: 'u1', name: 'Alice', color: '#ef4444' },
    });
    c2.emit('room:join', {
      boardId: 'test-board-1',
      user: { userId: 'u2', name: 'Bob', color: '#3b82f6' },
    });

    await Promise.all([s1Promise, s2Promise]);

    const el: BaseElement = {
      id: 'el-1',
      type: 'rect',
      x: 50,
      y: 60,
      width: 100,
      height: 80,
      rotation: 0,
      strokeColor: '#1e293b',
      fillColor: 'transparent',
      strokeWidth: 2,
      opacity: 1,
      zIndex: 'V',
      version: 1,
      updatedBy: 'u1',
      updatedAt: Date.now(),
      isDeleted: false,
    };

    const ackPromise = waitForEvent<{ opId: string; serverSeq: number }>(c1, 'op:ack');
    const broadcastPromise = waitForEvent<{ ops: unknown[]; serverSeq: number }>(
      c2,
      'op:broadcast',
    );

    c1.emit('op:submit', {
      opId: 'op-1',
      ops: [{ t: 'add', el }],
      baseSeq: 0,
    });

    const [ack, broadcast] = await Promise.all([ackPromise, broadcastPromise]);
    expect(ack.opId).toBe('op-1');
    expect(ack.serverSeq).toBe(1);
    expect(broadcast.serverSeq).toBe(1);
    expect(broadcast.ops).toHaveLength(1);

    c1.disconnect();
    c2.disconnect();
  });
});
