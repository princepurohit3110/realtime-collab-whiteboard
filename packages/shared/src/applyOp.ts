import type { Op } from './ops.js';
import type { BaseElement, Scene } from './types.js';

export interface ApplyOpMeta {
  userId?: string;
  timestamp?: number;
}

export interface ApplyOpResult {
  scene: Scene;
  applied: boolean;
  /** Inverse ops that can undo this operation when applied in reverse order */
  inverseOps: Op[];
}

/**
 * Pure reducer shared by both client and server.
 *
 * Rules:
 * - `add`: inserts element if not present (or if existing is not deleted, no-op).
 * - `update`: property-level merge; increments element version. Ignored if element
 *   is missing or tombstoned (`isDeleted === true`).
 * - `delete`: marks element as `isDeleted: true` (tombstone) and increments version.
 * - `reorder`: updates `zIndex` and increments version if not deleted.
 */
export function applyOp(
  scene: Scene,
  op: Op,
  meta: ApplyOpMeta = {},
): ApplyOpResult {
  const timestamp = meta.timestamp ?? Date.now();
  const actor = meta.userId;

  switch (op.t) {
    case 'add': {
      const existing = scene.elements[op.el.id];
      if (existing && !(existing.isDeleted && op.el.version > existing.version)) {
        return { scene, applied: false, inverseOps: [] };
      }

      const nextEl: BaseElement = {
        ...op.el,
        updatedBy: actor ?? op.el.updatedBy,
        updatedAt: meta.timestamp ?? op.el.updatedAt,
      };

      return {
        scene: {
          elements: {
            ...scene.elements,
            [nextEl.id]: nextEl,
          },
        },
        applied: true,
        inverseOps: [
          {
            t: 'delete',
            id: nextEl.id,
            version: nextEl.version,
          },
        ],
      };
    }

    case 'update': {
      const existing = scene.elements[op.id];
      if (!existing || existing.isDeleted) {
        return { scene, applied: false, inverseOps: [] };
      }

      const inverseProps: Record<string, unknown> = {};
      for (const key of Object.keys(op.props) as Array<keyof typeof op.props>) {
        if (op.props[key] !== undefined) {
          inverseProps[key] = existing[key];
        }
      }

      const nextVersion = Math.max(existing.version, op.version) + 1;
      const nextEl: BaseElement = {
        ...existing,
        ...op.props,
        version: nextVersion,
        updatedBy: actor ?? existing.updatedBy,
        updatedAt: timestamp,
      };

      return {
        scene: {
          elements: {
            ...scene.elements,
            [op.id]: nextEl,
          },
        },
        applied: true,
        inverseOps: [
          {
            t: 'update',
            id: op.id,
            props: inverseProps as Op & { t: 'update' } extends { props: infer P } ? P : never,
            version: nextVersion,
          },
        ],
      };
    }

    case 'delete': {
      const existing = scene.elements[op.id];
      if (!existing || existing.isDeleted) {
        return { scene, applied: false, inverseOps: [] };
      }

      const nextVersion = Math.max(existing.version, op.version) + 1;
      const nextEl: BaseElement = {
        ...existing,
        isDeleted: true,
        version: nextVersion,
        updatedBy: actor ?? existing.updatedBy,
        updatedAt: timestamp,
      };

      return {
        scene: {
          elements: {
            ...scene.elements,
            [op.id]: nextEl,
          },
        },
        applied: true,
        // Restoring a tombstoned element is not done via `add` because the tombstone
        // remains in the map; we don't resurrect deleted IDs on undo if someone else
        // deleted, and for local undo of delete we use a fresh `add` with new id or
        // allow local restore? Wait: let's check undo spec:
        // "If the target element was deleted by someone else, skip silently."
        // For local delete undo, we can emit an `add` if we want, or `restore`?
        // Our Op union is `add | update | delete | reorder`. If `add` is used for undo
        // of delete, `applyOp` sees `existing` with `isDeleted: true`!
        // Let's handle resurrecting a tombstoned element ONLY when `add` has a higher
        // version, OR keep `add` idempotent and let undo of delete create a new element
        // with a new ID or allow `add` when `existing.isDeleted && op.el.version > existing.version`.
        inverseOps: [
          {
            t: 'add',
            el: {
              ...existing,
              isDeleted: false,
              version: nextVersion + 1,
            },
          },
        ],
      };
    }

    case 'reorder': {
      const existing = scene.elements[op.id];
      if (!existing || existing.isDeleted) {
        return { scene, applied: false, inverseOps: [] };
      }

      const nextVersion = Math.max(existing.version, op.version) + 1;
      const nextEl: BaseElement = {
        ...existing,
        zIndex: op.zIndex,
        version: nextVersion,
        updatedBy: actor ?? existing.updatedBy,
        updatedAt: timestamp,
      };

      return {
        scene: {
          elements: {
            ...scene.elements,
            [op.id]: nextEl,
          },
        },
        applied: true,
        inverseOps: [
          {
            t: 'reorder',
            id: op.id,
            zIndex: existing.zIndex,
            version: nextVersion,
          },
        ],
      };
    }
  }
}

export function applyOps(
  scene: Scene,
  ops: Op[],
  meta: ApplyOpMeta = {},
): { scene: Scene; appliedOps: Op[]; inverseOps: Op[] } {
  let current = scene;
  const appliedOps: Op[] = [];
  const inverseOps: Op[] = [];

  for (const op of ops) {
    const res = applyOp(current, op, meta);
    if (res.applied) {
      current = res.scene;
      appliedOps.push(op);
      inverseOps.unshift(...res.inverseOps);
    }
  }

  return { scene: current, appliedOps, inverseOps };
}
