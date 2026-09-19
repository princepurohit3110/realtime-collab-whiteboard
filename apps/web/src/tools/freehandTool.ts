import { MAX_FREEHAND_POINTS, type BaseElement, type Point } from '@collab/shared';
import { nanoid } from 'nanoid';
import { simplifyPoints } from '@/lib/geometry';
import { usePresenceStore } from '@/store/presenceStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';
import { getNextZIndex, type CanvasPointerEvent, type Tool, type ToolState } from './Tool';

export class FreehandTool implements Tool {
  readonly name = 'freehand';
  private state: ToolState = 'idle';
  private origin: Point = { x: 0, y: 0 };
  private draft: BaseElement | null = null;

  onPointerDown(e: CanvasPointerEvent): void {
    const ui = useUIStore.getState();
    const userId = usePresenceStore.getState().localUser.userId;

    this.state = 'pointerDown';
    this.origin = e.world;

    const draft: BaseElement = {
      id: nanoid(12),
      type: 'freehand',
      x: e.world.x,
      y: e.world.y,
      width: 0,
      height: 0,
      rotation: 0,
      strokeColor: ui.strokeColor,
      fillColor: 'transparent',
      strokeWidth: ui.strokeWidth,
      opacity: ui.opacity,
      zIndex: getNextZIndex(),
      version: 1,
      updatedBy: userId,
      updatedAt: Date.now(),
      isDeleted: false,
      points: [0, 0],
    };

    this.draft = draft;
    ui.setDraftElement(draft);
  }

  onPointerMove(e: CanvasPointerEvent): void {
    if (this.state === 'idle' || !this.draft) return;
    this.state = 'dragging';

    const pts = this.draft.points ?? [0, 0];
    if (pts.length >= MAX_FREEHAND_POINTS * 2) return;

    const rx = e.world.x - this.origin.x;
    const ry = e.world.y - this.origin.y;
    const updated: BaseElement = {
      ...this.draft,
      points: [...pts, rx, ry],
    };

    this.draft = updated;
    useUIStore.getState().setDraftElement(updated);
  }

  onPointerUp(_e: CanvasPointerEvent): void {
    if (this.state === 'idle' || !this.draft) return;
    useUIStore.getState().setDraftElement(null);

    const rawPoints = this.draft.points ?? [];
    const simplified = simplifyPoints(rawPoints, 1.5);

    if (simplified.length >= 4) {
      const el: BaseElement = {
        ...this.draft,
        points: simplified,
      };
      syncEngine.submitOps([{ t: 'add', el }]);
    }

    this.draft = null;
    this.state = 'idle';
  }
}
