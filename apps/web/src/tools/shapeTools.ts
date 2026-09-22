import type { BaseElement, ElementType, Point } from '@collab/shared';
import { nanoid } from 'nanoid';
import { usePresenceStore } from '@/store/presenceStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';
import { getNextZIndex, type CanvasPointerEvent, type Tool, type ToolState } from './Tool';

export class ShapeTool implements Tool {
  readonly name: string;
  private readonly elementType: ElementType;
  private state: ToolState = 'idle';
  private startWorld: Point = { x: 0, y: 0 };
  private draft: BaseElement | null = null;

  constructor(elementType: ElementType) {
    this.elementType = elementType;
    this.name = elementType;
  }

  onPointerDown(e: CanvasPointerEvent): void {
    const ui = useUIStore.getState();
    const userId = usePresenceStore.getState().localUser.userId;

    if (this.elementType === 'text' || this.elementType === 'sticky') {
      const id = nanoid(12);
      const isSticky = this.elementType === 'sticky';
      const el: BaseElement = {
        id,
        type: this.elementType,
        x: e.world.x,
        y: e.world.y,
        width: isSticky ? 180 : 160,
        height: isSticky ? 140 : 36,
        rotation: 0,
        strokeColor: isSticky ? '#ca8a04' : ui.strokeColor,
        fillColor: isSticky
          ? ui.fillColor === 'transparent'
            ? '#fef08a'
            : ui.fillColor
          : 'transparent',
        strokeWidth: ui.strokeWidth,
        opacity: ui.opacity,
        zIndex: getNextZIndex(),
        version: 1,
        updatedBy: userId,
        updatedAt: Date.now(),
        isDeleted: false,
        content: isSticky ? 'Sticky note' : 'Double-click to edit',
        fontSize: isSticky ? 16 : 20,
      };
      syncEngine.submitOps([{ t: 'add', el }]);
      ui.setSelectedIds([id]);
      ui.setEditingTextId(id);
      ui.setActiveTool('select');
      return;
    }

    this.state = 'pointerDown';
    this.startWorld = e.world;

    const draft: BaseElement = {
      id: nanoid(12),
      type: this.elementType,
      x: e.world.x,
      y: e.world.y,
      width: 0,
      height: 0,
      rotation: 0,
      strokeColor: ui.strokeColor,
      fillColor: ui.fillColor,
      strokeWidth: ui.strokeWidth,
      opacity: ui.opacity,
      zIndex: getNextZIndex(),
      version: 1,
      updatedBy: userId,
      updatedAt: Date.now(),
      isDeleted: false,
      points:
        this.elementType === 'line' || this.elementType === 'arrow'
          ? [0, 0, 0, 0]
          : undefined,
    };

    this.draft = draft;
    ui.setDraftElement(draft);
  }

  onPointerMove(e: CanvasPointerEvent): void {
    if (this.state === 'idle' || !this.draft) return;
    this.state = 'dragging';

    const dx = e.world.x - this.startWorld.x;
    const dy = e.world.y - this.startWorld.y;

    let updated: BaseElement;
    if (this.elementType === 'line' || this.elementType === 'arrow') {
      updated = {
        ...this.draft,
        width: Math.abs(dx),
        height: Math.abs(dy),
        points: [0, 0, dx, dy],
      };
    } else {
      updated = {
        ...this.draft,
        x: dx < 0 ? e.world.x : this.startWorld.x,
        y: dy < 0 ? e.world.y : this.startWorld.y,
        width: Math.abs(dx),
        height: Math.abs(dy),
      };
    }

    this.draft = updated;
    useUIStore.getState().setDraftElement(updated);
  }

  onPointerUp(_e: CanvasPointerEvent): void {
    if (this.state === 'idle' || !this.draft) return;
    const ui = useUIStore.getState();
    ui.setDraftElement(null);

    const el = this.draft;
    this.draft = null;
    this.state = 'idle';

    const hasSize =
      this.elementType === 'line' || this.elementType === 'arrow'
        ? Math.hypot(el.points?.[2] ?? 0, el.points?.[3] ?? 0) > 4
        : el.width > 4 && el.height > 4;

    if (hasSize) {
      syncEngine.submitOps([{ t: 'add', el }]);
      ui.setSelectedIds([el.id]);
      ui.setActiveTool('select');
    }
  }
}
