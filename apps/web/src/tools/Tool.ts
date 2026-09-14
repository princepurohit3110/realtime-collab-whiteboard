import { generateKeyBetween, sortElementsByZIndex, type Point } from '@collab/shared';
import { useSceneStore } from '@/store/sceneStore';

export interface CanvasPointerEvent {
  world: Point;
  screen: Point;
  targetId: string | null;
  shiftKey: boolean;
  button: number;
}

export type ToolState = 'idle' | 'pointerDown' | 'dragging';

export interface Tool {
  readonly name: string;
  onPointerDown(e: CanvasPointerEvent): void;
  onPointerMove(e: CanvasPointerEvent): void;
  onPointerUp(e: CanvasPointerEvent): void;
  onKeyDown?(e: KeyboardEvent): void;
}

export function getNextZIndex(): string {
  const active = sortElementsByZIndex(
    Object.values(useSceneStore.getState().elements).filter((el) => !el.isDeleted),
  );
  const last = active[active.length - 1];
  return generateKeyBetween(last?.zIndex ?? null, null);
}
