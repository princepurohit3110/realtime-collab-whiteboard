import type { BaseElement, ElementUpdateProps } from './types.js';

export type Op =
  | {
      t: 'add';
      el: BaseElement;
    }
  | {
      t: 'update';
      id: string;
      props: ElementUpdateProps;
      version: number;
    }
  | {
      t: 'delete';
      id: string;
      version: number;
    }
  | {
      t: 'reorder';
      id: string;
      zIndex: string;
      version: number;
    };

export interface OpEnvelope {
  opId: string;
  ops: Op[];
  baseSeq: number;
}

export interface OpBroadcastPayload {
  ops: Op[];
  userId: string;
  serverSeq: number;
  opId?: string;
}

export interface RoomJoinPayload {
  boardId: string;
  user: {
    userId: string;
    name: string;
    color: string;
  };
}

export interface RoomStatePayload {
  boardId: string;
  title: string;
  scene: {
    elements: Record<string, BaseElement>;
  };
  users: Record<string, import('./types.js').PresenceUser>;
  serverSeq: number;
}

export interface OpAckPayload {
  opId: string;
  serverSeq: number;
}

export interface PresenceUpdatePayload {
  cursor: { x: number; y: number } | null;
  selectedIds: string[];
}

export interface ResyncRequestPayload {
  lastSeq: number;
}
