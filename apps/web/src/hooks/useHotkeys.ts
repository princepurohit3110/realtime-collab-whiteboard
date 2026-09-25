import { generateKeyBetween, sortElementsByZIndex, type BaseElement, type Op, type ToolType } from '@collab/shared';
import { nanoid } from 'nanoid';
import { useEffect } from 'react';
import { usePresenceStore } from '@/store/presenceStore';
import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';

const TOOL_SHORTCUTS: Record<string, ToolType> = {
  v: 'select',
  r: 'rect',
  o: 'ellipse',
  l: 'line',
  a: 'arrow',
  p: 'freehand',
  t: 'text',
  n: 'sticky',
  e: 'eraser',
  h: 'pan',
};

export function useHotkeys(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        useUIStore.getState().setIsSpacePressed(true);
        return;
      }

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          syncEngine.redo();
        } else {
          syncEngine.undo();
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        syncEngine.redo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const ui = useUIStore.getState();
        const elements = useSceneStore.getState().elements;
        const userId = usePresenceStore.getState().localUser.userId;
        const active = sortElementsByZIndex(
          Object.values(elements).filter((el) => !el.isDeleted),
        );
        let lastZ = active[active.length - 1]?.zIndex ?? null;

        const ops: Op[] = [];
        const newIds: string[] = [];
        for (const id of ui.selectedIds) {
          const el = elements[id];
          if (!el || el.isDeleted) continue;
          const nextZ = generateKeyBetween(lastZ, null);
          lastZ = nextZ;
          const newId = nanoid(12);
          const copy: BaseElement = {
            ...el,
            id: newId,
            x: el.x + 24,
            y: el.y + 24,
            zIndex: nextZ,
            version: 1,
            updatedBy: userId,
            updatedAt: Date.now(),
          };
          ops.push({ t: 'add', el: copy });
          newIds.push(newId);
        }
        if (ops.length > 0) {
          syncEngine.submitOps(ops);
          ui.setSelectedIds(newIds);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const ui = useUIStore.getState();
        if (ui.selectedIds.length === 0) return;
        const elements = useSceneStore.getState().elements;
        const ops: Op[] = [];
        for (const id of ui.selectedIds) {
          const el = elements[id];
          if (el && !el.isDeleted) {
            ops.push({ t: 'delete', id, version: el.version });
          }
        }
        if (ops.length > 0) {
          syncEngine.submitOps(ops);
          ui.setSelectedIds([]);
        }
        return;
      }

      if (e.key === 'Escape') {
        useUIStore.getState().setSelectedIds([]);
        useUIStore.getState().setEditingTextId(null);
        useUIStore.getState().setActiveTool('select');
        return;
      }

      if (!mod && !e.altKey) {
        const mapped = TOOL_SHORTCUTS[e.key.toLowerCase()];
        if (mapped) {
          useUIStore.getState().setActiveTool(mapped);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        useUIStore.getState().setIsSpacePressed(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
}
