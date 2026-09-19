import type { Point } from '@collab/shared';
import { useUIStore } from '@/store/uiStore';
import type { CanvasPointerEvent, Tool, ToolState } from './Tool';

export class PanTool implements Tool {
  readonly name = 'pan';
  private state: ToolState = 'idle';
  private startScreen: Point = { x: 0, y: 0 };
  private startPan: Point = { x: 0, y: 0 };

  onPointerDown(e: CanvasPointerEvent): void {
    this.state = 'pointerDown';
    this.startScreen = e.screen;
    this.startPan = useUIStore.getState().pan;
  }

  onPointerMove(e: CanvasPointerEvent): void {
    if (this.state === 'idle') return;
    this.state = 'dragging';
    useUIStore.getState().setPan({
      x: this.startPan.x + (e.screen.x - this.startScreen.x),
      y: this.startPan.y + (e.screen.y - this.startScreen.y),
    });
  }

  onPointerUp(): void {
    this.state = 'idle';
  }
}
