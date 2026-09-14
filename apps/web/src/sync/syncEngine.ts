import type {
  Op,
  OpAckPayload,
  OpBroadcastPayload,
  Point,
  PresenceUser,
  RoomStatePayload,
} from '@collab/shared';
import { nanoid } from 'nanoid';
import { throttle } from '@/lib/throttle';
import { useHistoryStore } from '@/store/historyStore';
import { usePresenceStore } from '@/store/presenceStore';
import { useSceneStore } from '@/store/sceneStore';
import { OpQueue } from './opQueue';
import { getSocket } from './socketClient';

class SyncEngine {
  private boardId: string | null = null;
  private serverSeq = 0;
  private hasJoinedOnce = false;
  private readonly opQueue = new OpQueue();
  private listenersBound = false;

  private readonly sendPresenceThrottled = throttle(
    (cursor: Point | null, selectedIds: string[]) => {
      const socket = getSocket();
      if (!socket.connected) return;
      socket.volatile.emit('presence:update', { cursor, selectedIds });
    },
    50,
  );

  connect(boardId: string): void {
    this.boardId = boardId;
    this.hasJoinedOnce = false;
    this.serverSeq = 0;
    this.opQueue.clear();
    useHistoryStore.getState().clear();

    const socket = getSocket();
    if (!this.listenersBound) {
      this.bindListeners();
      this.listenersBound = true;
    }

    usePresenceStore.getState().setConnectionStatus('connecting');
    if (socket.connected) {
      this.joinRoom();
    } else {
      socket.connect();
    }
  }

  disconnect(): void {
    this.boardId = null;
    this.hasJoinedOnce = false;
    const socket = getSocket();
    if (socket.connected) {
      socket.disconnect();
    }
  }

  submitOps(ops: Op[], recordHistory = true): void {
    if (ops.length === 0) return;

    const userId = usePresenceStore.getState().localUser.userId;
    const inverseOps = useSceneStore.getState().applyLocalOps(ops, userId);

    if (recordHistory && inverseOps.length > 0) {
      useHistoryStore.getState().push({
        forward: ops,
        inverse: inverseOps,
      });
    }

    const opId = nanoid(12);
    const entry = {
      opId,
      ops,
      baseSeq: this.serverSeq,
      createdAt: Date.now(),
    };

    this.opQueue.enqueue(entry);

    const socket = getSocket();
    if (socket.connected) {
      socket.emit('op:submit', {
        opId: entry.opId,
        ops: entry.ops,
        baseSeq: entry.baseSeq,
      });
    }
  }

  undo(): void {
    const entry = useHistoryStore.getState().popUndo();
    if (!entry) return;

    const userId = usePresenceStore.getState().localUser.userId;
    const elements = useSceneStore.getState().elements;

    // Filter out inverse ops targeting elements deleted by someone else
    const validInverse = entry.inverse.filter((op) => {
      if (op.t === 'update' || op.t === 'reorder') {
        const el = elements[op.id];
        return Boolean(el && !el.isDeleted);
      }
      return true;
    });

    if (validInverse.length === 0) return;

    const redoInverse = useSceneStore.getState().applyLocalOps(validInverse, userId);
    if (redoInverse.length > 0) {
      useHistoryStore.getState().pushRedo({
        forward: validInverse,
        inverse: redoInverse,
      });
    }

    this.enqueueAndEmit(validInverse);
  }

  redo(): void {
    const entry = useHistoryStore.getState().popRedo();
    if (!entry) return;

    const userId = usePresenceStore.getState().localUser.userId;
    const undoInverse = useSceneStore.getState().applyLocalOps(entry.inverse, userId);
    if (undoInverse.length > 0) {
      useHistoryStore.getState().pushUndoOnly({
        forward: entry.inverse,
        inverse: undoInverse,
      });
    }

    this.enqueueAndEmit(entry.inverse);
  }

  updatePresence(cursor: Point | null, selectedIds: string[]): void {
    this.sendPresenceThrottled(cursor, selectedIds);
  }

  private enqueueAndEmit(ops: Op[]): void {
    if (ops.length === 0) return;
    const opId = nanoid(12);
    const entry = {
      opId,
      ops,
      baseSeq: this.serverSeq,
      createdAt: Date.now(),
    };
    this.opQueue.enqueue(entry);

    const socket = getSocket();
    if (socket.connected) {
      socket.emit('op:submit', {
        opId: entry.opId,
        ops: entry.ops,
        baseSeq: entry.baseSeq,
      });
    }
  }

  private joinRoom(): void {
    if (!this.boardId) return;
    const socket = getSocket();
    const user = usePresenceStore.getState().localUser;
    socket.emit('room:join', {
      boardId: this.boardId,
      user,
    });
  }

  private flushPendingOps(): void {
    const socket = getSocket();
    if (!socket.connected) return;
    for (const entry of this.opQueue.getPending()) {
      socket.emit('op:submit', {
        opId: entry.opId,
        ops: entry.ops,
        baseSeq: this.serverSeq,
      });
    }
  }

  private bindListeners(): void {
    const socket = getSocket();

    socket.on('connect', () => {
      usePresenceStore.getState().setConnectionStatus('connected');
      if (!this.boardId) return;

      if (this.hasJoinedOnce) {
        this.joinRoom();
        socket.emit('resync:request', { lastSeq: this.serverSeq });
      } else {
        this.joinRoom();
      }
    });

    socket.on('disconnect', () => {
      usePresenceStore.getState().setConnectionStatus('disconnected');
    });

    socket.on('room:state', (payload: RoomStatePayload) => {
      this.hasJoinedOnce = true;
      this.serverSeq = payload.serverSeq;
      useSceneStore.getState().setScene(payload.scene);
      usePresenceStore.getState().setRemoteUsers(payload.users);
      this.flushPendingOps();
    });

    socket.on('op:ack', (payload: OpAckPayload) => {
      this.opQueue.ack(payload.opId);
      if (payload.serverSeq > this.serverSeq) {
        this.serverSeq = payload.serverSeq;
      }
    });

    socket.on('op:broadcast', (payload: OpBroadcastPayload) => {
      const localUserId = usePresenceStore.getState().localUser.userId;
      if (payload.userId === localUserId) return;

      useSceneStore.getState().applyRemoteOps(payload.ops, payload.userId);
      if (payload.serverSeq > this.serverSeq) {
        this.serverSeq = payload.serverSeq;
      }
    });

    socket.on(
      'resync:ops',
      (payload: {
        entries: Array<{ seq: number; ops: Op[]; userId: string }>;
        serverSeq: number;
      }) => {
        for (const entry of payload.entries) {
          useSceneStore.getState().applyRemoteOps(entry.ops, entry.userId);
        }
        this.serverSeq = payload.serverSeq;
        this.flushPendingOps();
      },
    );

    socket.on('presence:join', (payload: { user?: PresenceUser }) => {
      if (payload.user) {
        usePresenceStore.getState().upsertRemoteUser(payload.user);
      }
    });

    socket.on(
      'presence:update',
      (payload: { userId: string; cursor: Point | null; selectedIds: string[] }) => {
        usePresenceStore
          .getState()
          .updateRemoteCursor(payload.userId, payload.cursor, payload.selectedIds);
      },
    );

    socket.on('presence:leave', (payload: { userId: string }) => {
      usePresenceStore.getState().removeRemoteUser(payload.userId);
    });
  }
}

export const syncEngine = new SyncEngine();
