import type { Op, Point } from '@collab/shared';
import { getElementBounds, rectsIntersect } from '@/lib/geometry';
import { useHistoryStore } from '@/store/historyStore';
import { usePresenceStore } from '@/store/presenceStore';
import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';
import type { CanvasPointerEvent, Tool, ToolState } from './Tool';

export class SelectTool implements Tool {
  readonly name = 'select';
  private state: ToolState = 'idle';
  private mode: 'none' | 'move' | 'marquee' = 'none';
  private startWorld: Point = { x: 0, y: 0 };
  private initialPositions = new Map<string, { x: number; y: number; version: number }>();

  onPointerDown(e: CanvasPointerEvent): void {
    this.state = 'pointerDown';
    this.startWorld = e.world;
    const ui = useUIStore.getState();

    if (e.targetId) {
      let nextSelected = ui.selectedIds;
      if (e.shiftKey) {
        nextSelected = ui.selectedIds.includes(e.targetId)
          ? ui.selectedIds.filter((id) => id !== e.targetId)
          : [...ui.selectedIds, e.targetId];
      } else if (!ui.selectedIds.includes(e.targetId)) {
        nextSelected = [e.targetId];
      }
      ui.setSelectedIds(nextSelected);

      this.mode = 'move';
      this.initialPositions.clear();
      const elements = useSceneStore.getState().elements;
      for (const id of nextSelected) {
        const el = elements[id];
        if (el && !el.isDeleted) {
          this.initialPositions.set(id, {
            x: el.x,
            y: el.y,
            version: el.version,
          });
        }
      }
    } else {
      if (!e.shiftKey) {
        ui.setSelectedIds([]);
      }
      this.mode = 'marquee';
      ui.setMarqueeBox({ x: e.world.x, y: e.world.y, width: 0, height: 0 });
    }
  }

  onPointerMove(e: CanvasPointerEvent): void {
    if (this.state === 'idle') return;
    this.state = 'dragging';

    const dx = e.world.x - this.startWorld.x;
    const dy = e.world.y - this.startWorld.y;

    if (this.mode === 'marquee') {
      useUIStore.getState().setMarqueeBox({
        x: Math.min(this.startWorld.x, e.world.x),
        y: Math.min(this.startWorld.y, e.world.y),
        width: Math.abs(dx),
        height: Math.abs(dy),
      });
      return;
    }

    if (this.mode === 'move' && this.initialPositions.size > 0) {
      const elements = useSceneStore.getState().elements;
      const ops: Op[] = [];
      for (const [id, init] of this.initialPositions.entries()) {
        const el = elements[id];
        if (!el || el.isDeleted) continue;
        ops.push({
          t: 'update',
          id,
          props: { x: init.x + dx, y: init.y + dy },
          version: el.version,
        });
      }
      if (ops.length > 0) {
        // Optimistic preview without pushing per-frame history
        syncEngine.submitOps(ops, false);
      }
    }
  }

  onPointerUp(e: CanvasPointerEvent): void {
    if (this.state === 'idle') return;

    if (this.mode === 'marquee') {
      const box = useUIStore.getState().marqueeBox;
      useUIStore.getState().setMarqueeBox(null);
      if (box && (box.width > 4 || box.height > 4)) {
        const elements = useSceneStore.getState().elements;
        const hitIds = Object.values(elements)
          .filter((el) => !el.isDeleted && rectsIntersect(getElementBounds(el), box))
          .map((el) => el.id);
        useUIStore.getState().setSelectedIds(hitIds);
      }
    } else if (this.mode === 'move' && this.state === 'dragging') {
      const dx = e.world.x - this.startWorld.x;
      const dy = e.world.y - this.startWorld.y;

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        const elements = useSceneStore.getState().elements;
        const forward: Op[] = [];
        const inverse: Op[] = [];

        for (const [id, init] of this.initialPositions.entries()) {
          const el = elements[id];
          if (!el || el.isDeleted) continue;
          forward.push({
            t: 'update',
            id,
            props: { x: init.x + dx, y: init.y + dy },
            version: el.version,
          });
          inverse.push({
            t: 'update',
            id,
            props: { x: init.x, y: init.y },
            version: el.version + 1,
          });
        }

        if (forward.length > 0) {
          useHistoryStore.getState().push({ forward, inverse });
        }
      }
    }

    this.state = 'idle';
    this.mode = 'none';
    this.initialPositions.clear();
    void usePresenceStore.getState().localUser.userId;
  }
}
