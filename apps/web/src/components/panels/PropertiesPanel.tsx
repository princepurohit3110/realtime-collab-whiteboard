'use client';

import { generateKeyBetween, sortElementsByZIndex, type Op } from '@collab/shared';
import type Konva from 'konva';
import { ArrowDown, ArrowUp, Download, Trash2 } from 'lucide-react';
import React from 'react';
import { exportElementsToSVG, exportStageToPNG } from '@/lib/export';
import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';

const COLORS = [
  '#1e293b',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  'transparent',
];

interface PropertiesPanelProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({ stageRef }) => {
  const selectedIds = useUIStore((s) => s.selectedIds);
  const strokeColor = useUIStore((s) => s.strokeColor);
  const fillColor = useUIStore((s) => s.fillColor);
  const strokeWidth = useUIStore((s) => s.strokeWidth);
  const opacity = useUIStore((s) => s.opacity);
  const zoom = useUIStore((s) => s.zoom);
  const setStyle = useUIStore((s) => s.setStyle);
  const setSelectedIds = useUIStore((s) => s.setSelectedIds);
  const setZoom = useUIStore((s) => s.setZoom);
  const elements = useSceneStore((s) => s.elements);

  const applyToSelected = (patch: {
    strokeColor?: string;
    fillColor?: string;
    strokeWidth?: number;
    opacity?: number;
  }) => {
    setStyle(patch);
    if (selectedIds.length === 0) return;

    const ops: Op[] = [];
    for (const id of selectedIds) {
      const el = elements[id];
      if (el && !el.isDeleted) {
        ops.push({ t: 'update', id, props: patch, version: el.version });
      }
    }
    if (ops.length > 0) {
      syncEngine.submitOps(ops);
    }
  };

  const reorderSelected = (direction: 'front' | 'back') => {
    if (selectedIds.length === 0) return;
    const sorted = sortElementsByZIndex(
      Object.values(elements).filter((el) => !el.isDeleted),
    );
    if (sorted.length === 0) return;

    const firstZ = sorted[0]?.zIndex ?? null;
    const lastZ = sorted[sorted.length - 1]?.zIndex ?? null;

    const ops: Op[] = [];
    for (const id of selectedIds) {
      const el = elements[id];
      if (!el || el.isDeleted) continue;
      const newZ =
        direction === 'front'
          ? generateKeyBetween(lastZ, null)
          : generateKeyBetween(null, firstZ);
      ops.push({ t: 'reorder', id, zIndex: newZ, version: el.version });
    }
    if (ops.length > 0) {
      syncEngine.submitOps(ops);
    }
  };

  const deleteSelected = () => {
    const ops: Op[] = [];
    for (const id of selectedIds) {
      const el = elements[id];
      if (el && !el.isDeleted) {
        ops.push({ t: 'delete', id, version: el.version });
      }
    }
    if (ops.length > 0) {
      syncEngine.submitOps(ops);
      setSelectedIds([]);
    }
  };

  return (
    <div className="fixed left-4 top-20 z-20 w-56 bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-lg p-3 space-y-3 text-xs">
      <div>
        <div className="font-semibold text-slate-600 mb-1.5">Stroke</div>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.filter((c) => c !== 'transparent').map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => applyToSelected({ strokeColor: color })}
              style={{ backgroundColor: color }}
              className={`w-5 h-5 rounded-full border ${
                strokeColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : 'border-slate-300'
              }`}
            />
          ))}
        </div>
      </div>

      <div>
        <div className="font-semibold text-slate-600 mb-1.5">Fill</div>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => applyToSelected({ fillColor: color })}
              style={{
                backgroundColor: color === 'transparent' ? '#ffffff' : color,
              }}
              className={`w-5 h-5 rounded-full border ${
                fillColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : 'border-slate-300'
              }`}
              title={color}
            >
              {color === 'transparent' && (
                <span className="block w-full h-0.5 bg-red-400 rotate-45" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between font-semibold text-slate-600 mb-1">
          <span>Stroke Width</span>
          <span>{strokeWidth}px</span>
        </div>
        <input
          type="range"
          min={1}
          max={16}
          value={strokeWidth}
          onChange={(e) => applyToSelected({ strokeWidth: Number(e.target.value) })}
          className="w-full accent-blue-600"
        />
      </div>

      <div>
        <div className="flex justify-between font-semibold text-slate-600 mb-1">
          <span>Opacity</span>
          <span>{Math.round(opacity * 100)}%</span>
        </div>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={opacity}
          onChange={(e) => applyToSelected({ opacity: Number(e.target.value) })}
          className="w-full accent-blue-600"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1">
          <button
            type="button"
            title="Bring to front"
            onClick={() => reorderSelected('front')}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <ArrowUp size={14} /> Front
          </button>
          <button
            type="button"
            title="Send to back"
            onClick={() => reorderSelected('back')}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <ArrowDown size={14} /> Back
          </button>
          <button
            type="button"
            title="Delete selected"
            onClick={deleteSelected}
            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}

      <div className="pt-2 border-t border-slate-200 space-y-1.5">
        <div className="flex items-center justify-between text-slate-600">
          <span className="font-semibold">Zoom</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom(zoom - 0.15)}
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200"
            >
              -
            </button>
            <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom(zoom + 0.15)}
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              if (stageRef.current) exportStageToPNG(stageRef.current);
            }}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium"
          >
            <Download size={13} /> PNG
          </button>
          <button
            type="button"
            onClick={() => exportElementsToSVG(elements)}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium"
          >
            <Download size={13} /> SVG
          </button>
        </div>
      </div>
    </div>
  );
};
