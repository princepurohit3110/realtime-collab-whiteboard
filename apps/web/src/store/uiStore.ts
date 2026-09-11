import type { BaseElement, Point, ToolType } from '@collab/shared';
import { create } from 'zustand';

interface MarqueeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface UIState {
  activeTool: ToolType;
  selectedIds: string[];
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  pan: Point;
  zoom: number;
  stageSize: { width: number; height: number };
  draftElement: BaseElement | null;
  marqueeBox: MarqueeBox | null;
  editingTextId: string | null;
  isSpacePressed: boolean;

  setActiveTool: (tool: ToolType) => void;
  setSelectedIds: (ids: string[]) => void;
  setStyle: (
    patch: Partial<Pick<UIState, 'strokeColor' | 'fillColor' | 'strokeWidth' | 'opacity'>>,
  ) => void;
  setPan: (pan: Point) => void;
  setZoom: (zoom: number) => void;
  setStageSize: (size: { width: number; height: number }) => void;
  setDraftElement: (el: BaseElement | null) => void;
  setMarqueeBox: (box: MarqueeBox | null) => void;
  setEditingTextId: (id: string | null) => void;
  setIsSpacePressed: (pressed: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTool: 'select',
  selectedIds: [],
  strokeColor: '#1e293b',
  fillColor: 'transparent',
  strokeWidth: 2,
  opacity: 1,
  pan: { x: 0, y: 0 },
  zoom: 1,
  stageSize: { width: 1200, height: 800 },
  draftElement: null,
  marqueeBox: null,
  editingTextId: null,
  isSpacePressed: false,

  setActiveTool: (activeTool) => set({ activeTool }),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setStyle: (patch) => set(patch),
  setPan: (pan) => set({ pan }),
  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.1, zoom)) }),
  setStageSize: (stageSize) => set({ stageSize }),
  setDraftElement: (draftElement) => set({ draftElement }),
  setMarqueeBox: (marqueeBox) => set({ marqueeBox }),
  setEditingTextId: (editingTextId) => set({ editingTextId }),
  setIsSpacePressed: (isSpacePressed) => set({ isSpacePressed }),
}));
