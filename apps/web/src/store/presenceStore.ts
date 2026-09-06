import type { Point, PresenceUser } from '@collab/shared';
import { nanoid } from 'nanoid';
import { create } from 'zustand';

const CURSOR_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

function createLocalUser(): { userId: string; name: string; color: string } {
  if (typeof window !== 'undefined') {
    const saved = window.sessionStorage.getItem('collab_user');
    if (saved) {
      try {
        return JSON.parse(saved) as { userId: string; name: string; color: string };
      } catch {
        // ignore invalid storage
      }
    }
  }

  const userId = nanoid(10);
  const color = CURSOR_COLORS[Math.floor(Math.random() * CURSOR_COLORS.length)] ?? '#3b82f6';
  const name = `User-${userId.slice(0, 4)}`;
  const user = { userId, name, color };

  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem('collab_user', JSON.stringify(user));
  }
  return user;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface PresenceState {
  localUser: { userId: string; name: string; color: string };
  remoteUsers: Record<string, PresenceUser>;
  connectionStatus: ConnectionStatus;
  setLocalName: (name: string) => void;
  setRemoteUsers: (users: Record<string, PresenceUser>) => void;
  upsertRemoteUser: (user: PresenceUser) => void;
  updateRemoteCursor: (userId: string, cursor: Point | null, selectedIds: string[]) => void;
  removeRemoteUser: (userId: string) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  localUser: createLocalUser(),
  remoteUsers: {},
  connectionStatus: 'connecting',

  setLocalName: (name) =>
    set((state) => {
      const updated = { ...state.localUser, name };
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('collab_user', JSON.stringify(updated));
      }
      return { localUser: updated };
    }),

  setRemoteUsers: (users) =>
    set((state) => {
      const filtered: Record<string, PresenceUser> = {};
      for (const [id, user] of Object.entries(users)) {
        if (id !== state.localUser.userId) {
          filtered[id] = user;
        }
      }
      return { remoteUsers: filtered };
    }),

  upsertRemoteUser: (user) =>
    set((state) => {
      if (user.userId === state.localUser.userId) return state;
      return {
        remoteUsers: {
          ...state.remoteUsers,
          [user.userId]: user,
        },
      };
    }),

  updateRemoteCursor: (userId, cursor, selectedIds) =>
    set((state) => {
      const existing = state.remoteUsers[userId];
      if (!existing) return state;
      return {
        remoteUsers: {
          ...state.remoteUsers,
          [userId]: { ...existing, cursor, selectedIds },
        },
      };
    }),

  removeRemoteUser: (userId) =>
    set((state) => {
      const next = { ...state.remoteUsers };
      delete next[userId];
      return { remoteUsers: next };
    }),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
}));
