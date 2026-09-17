import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';
import type { CanvasPointerEvent, Tool, ToolState } from './Tool';

export class EraserTool implements Tool {
  readonly name = 'eraser';
  private state: ToolState = 'idle';

  private eraseTarget(targetId: string | null): void {
    if (!targetId) return;
    const el = useSceneStore.getState().elements[targetId];
    if (!el || el.isDeleted) return;

    syncEngine.submitOps([{ t: 'delete', id: el.id, version: el.version }]);
    const ui = useUIStore.getState();
    if (ui.selectedIds.includes(el.id)) {
      ui.setSelectedIds(ui.selectedIds.filter((id) => id !== el.id));
    }
  }

  onPointerDown(e: CanvasPointerEvent): void {
    this.state = 'pointerDown';
    this.eraseTarget(e.targetId);
  }

  onPointerMove(e: CanvasPointerEvent): void {
    if (this.state === 'idle') return;
    this.state = 'dragging';
    this.eraseTarget(e.targetId);
  }

  onPointerUp(): void {
    this.state = 'idle';
  }
}
