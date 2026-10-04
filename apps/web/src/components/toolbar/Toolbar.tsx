'use client';

import type { ToolType } from '@collab/shared';
import {
  ArrowUpRight,
  Circle,
  Eraser,
  Hand,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  Square,
  StickyNote,
  Type,
  Undo2,
} from 'lucide-react';
import React from 'react';
import { useHistoryStore } from '@/store/historyStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';

const TOOL_ITEMS: Array<{
  type: ToolType;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}> = [
  { type: 'select', label: 'Select', shortcut: 'V', icon: <MousePointer2 size={18} /> },
  { type: 'pan', label: 'Pan', shortcut: 'H', icon: <Hand size={18} /> },
  { type: 'rect', label: 'Rectangle', shortcut: 'R', icon: <Square size={18} /> },
  { type: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: <Circle size={18} /> },
  { type: 'line', label: 'Line', shortcut: 'L', icon: <Minus size={18} /> },
  { type: 'arrow', label: 'Arrow', shortcut: 'A', icon: <ArrowUpRight size={18} /> },
  { type: 'freehand', label: 'Pen', shortcut: 'P', icon: <Pencil size={18} /> },
  { type: 'text', label: 'Text', shortcut: 'T', icon: <Type size={18} /> },
  { type: 'sticky', label: 'Sticky Note', shortcut: 'N', icon: <StickyNote size={18} /> },
  { type: 'eraser', label: 'Eraser', shortcut: 'E', icon: <Eraser size={18} /> },
];

export const Toolbar: React.FC = () => {
  const activeTool = useUIStore((s) => s.activeTool);
  const setActiveTool = useUIStore((s) => s.setActiveTool);
  const canUndo = useHistoryStore((s) => s.undoStack.length > 0);
  const canRedo = useHistoryStore((s) => s.redoStack.length > 0);

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-lg px-2 py-1.5">
      {TOOL_ITEMS.map((item) => {
        const active = activeTool === item.type;
        return (
          <button
            key={item.type}
            type="button"
            title={`${item.label} (${item.shortcut})`}
            onClick={() => setActiveTool(item.type)}
            className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-colors ${
              active
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {item.icon}
            <span
              className={`absolute bottom-0.5 right-1 text-[9px] font-medium ${
                active ? 'text-blue-100' : 'text-slate-400'
              }`}
            >
              {item.shortcut}
            </span>
          </button>
        );
      })}

      <div className="w-px h-6 bg-slate-200 mx-1" />

      <button
        type="button"
        title="Undo (Ctrl+Z)"
        disabled={!canUndo}
        onClick={() => syncEngine.undo()}
        className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none"
      >
        <Undo2 size={18} />
      </button>
      <button
        type="button"
        title="Redo (Ctrl+Shift+Z)"
        disabled={!canRedo}
        onClick={() => syncEngine.redo()}
        className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none"
      >
        <Redo2 size={18} />
      </button>
    </div>
  );
};
