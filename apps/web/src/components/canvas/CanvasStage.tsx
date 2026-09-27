'use client';

import { sortElementsByZIndex } from '@collab/shared';
import type Konva from 'konva';
import React, { useEffect, useMemo, useRef } from 'react';
import { Layer, Stage } from 'react-konva';
import { isElementInViewport, screenToWorld, worldToScreen } from '@/lib/geometry';
import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';
import { tools } from '@/tools';
import { CursorsLayer } from './CursorsLayer';
import { ElementRenderer, ElementShape } from './ElementRenderer';
import { GridLayer } from './GridLayer';
import { SelectionLayer } from './SelectionLayer';

interface CanvasStageProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({ stageRef }) => {
  const elements = useSceneStore((s) => s.elements);
  const activeTool = useUIStore((s) => s.activeTool);
  const selectedIds = useUIStore((s) => s.selectedIds);
  const pan = useUIStore((s) => s.pan);
  const zoom = useUIStore((s) => s.zoom);
  const stageSize = useUIStore((s) => s.stageSize);
  const draftElement = useUIStore((s) => s.draftElement);
  const editingTextId = useUIStore((s) => s.editingTextId);
  const isSpacePressed = useUIStore((s) => s.isSpacePressed);
  const setStageSize = useUIStore((s) => s.setStageSize);
  const setEditingTextId = useUIStore((s) => s.setEditingTextId);

  const isPanningMiddleRef = useRef(false);

  useEffect(() => {
    const updateSize = () => {
      setStageSize({ width: window.innerWidth, height: window.innerHeight });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [setStageSize]);

  const visibleIds = useMemo(() => {
    const sorted = sortElementsByZIndex(
      Object.values(elements).filter((el) => !el.isDeleted),
    );
    return sorted
      .filter((el) => isElementInViewport(el, pan, zoom, stageSize))
      .map((el) => el.id);
  }, [elements, pan, zoom, stageSize]);

  const getPointerEvent = (evt: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const stage = evt.target.getStage();
    const pos = stage?.getPointerPosition() ?? { x: 0, y: 0 };
    const world = screenToWorld(pos, pan, zoom);

    let targetId: string | null = null;
    let node: Konva.Node | null = evt.target;
    while (node && node !== stage) {
      if (node.name() === 'wb-element' && node.id()) {
        targetId = node.id();
        break;
      }
      node = node.getParent();
    }

    const nativeEvt = evt.evt as MouseEvent;
    return {
      world,
      screen: pos,
      targetId,
      shiftKey: Boolean(nativeEvt.shiftKey),
      button: nativeEvt.button ?? 0,
    };
  };

  const handleMouseDown = (evt: Konva.KonvaEventObject<MouseEvent>) => {
    if (editingTextId) {
      setEditingTextId(null);
    }
    const pe = getPointerEvent(evt);
    if (pe.button === 1 || isSpacePressed) {
      isPanningMiddleRef.current = true;
      tools.pan.onPointerDown(pe);
      return;
    }
    tools[activeTool].onPointerDown(pe);
  };

  const handleMouseMove = (evt: Konva.KonvaEventObject<MouseEvent>) => {
    const pe = getPointerEvent(evt);
    syncEngine.updatePresence(pe.world, selectedIds);

    if (isPanningMiddleRef.current) {
      tools.pan.onPointerMove(pe);
      return;
    }
    tools[activeTool].onPointerMove(pe);
  };

  const handleMouseUp = (evt: Konva.KonvaEventObject<MouseEvent>) => {
    const pe = getPointerEvent(evt);
    if (isPanningMiddleRef.current) {
      tools.pan.onPointerUp(pe);
      isPanningMiddleRef.current = false;
      return;
    }
    tools[activeTool].onPointerUp(pe);
  };

  const handleWheel = (evt: Konva.KonvaEventObject<WheelEvent>) => {
    evt.evt.preventDefault();
    const stage = evt.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.08;
    const oldZoom = zoom;
    const nextZoom =
      evt.evt.deltaY < 0 ? oldZoom * scaleBy : oldZoom / scaleBy;
    const clampedZoom = Math.min(4, Math.max(0.1, nextZoom));

    const worldPoint = screenToWorld(pointer, pan, oldZoom);
    const nextPan = {
      x: pointer.x - worldPoint.x * clampedZoom,
      y: pointer.y - worldPoint.y * clampedZoom,
    };

    useUIStore.getState().setZoom(clampedZoom);
    useUIStore.getState().setPan(nextPan);
  };

  const editingEl = editingTextId ? elements[editingTextId] : undefined;
  const editingScreenPos = editingEl
    ? worldToScreen({ x: editingEl.x, y: editingEl.y }, pan, zoom)
    : null;

  const cursorClass =
    isSpacePressed || activeTool === 'pan'
      ? 'cursor-grab'
      : activeTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-50 ${cursorClass}`}>
      <Stage
        ref={stageRef as React.RefObject<Konva.Stage>}
        width={stageSize.width}
        height={stageSize.height}
        x={pan.x}
        y={pan.y}
        scaleX={zoom}
        scaleY={zoom}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onMouseLeave={() => syncEngine.updatePresence(null, selectedIds)}
      >
        <GridLayer />
        <Layer>
          {visibleIds.map((id) => (
            <ElementRenderer key={id} id={id} />
          ))}
          {draftElement && <ElementShape el={draftElement} isDraft={true} />}
        </Layer>
        <SelectionLayer stageRef={stageRef} />
        <CursorsLayer />
      </Stage>

      {editingEl && editingScreenPos && (
        <textarea
          autoFocus
          defaultValue={editingEl.content ?? ''}
          style={{
            position: 'absolute',
            left: editingScreenPos.x,
            top: editingScreenPos.y,
            width: Math.max(120, editingEl.width * zoom),
            height: Math.max(40, editingEl.height * zoom),
            fontSize: (editingEl.fontSize ?? 18) * zoom,
            background:
              editingEl.type === 'sticky' ? '#fef9c3' : 'rgba(255,255,255,0.92)',
          }}
          className="p-2 border-2 border-blue-500 rounded shadow-md outline-none resize-none text-slate-900 z-30"
          onBlur={(e) => {
            syncEngine.submitOps([
              {
                t: 'update',
                id: editingEl.id,
                props: { content: e.target.value },
                version: editingEl.version,
              },
            ]);
            setEditingTextId(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setEditingTextId(null);
            }
          }}
        />
      )}
    </div>
  );
};
