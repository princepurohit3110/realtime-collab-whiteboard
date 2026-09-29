'use client';

import type Konva from 'konva';
import React, { useEffect, useRef } from 'react';
import { Layer, Rect, Transformer } from 'react-konva';
import { useUIStore } from '@/store/uiStore';

interface SelectionLayerProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export const SelectionLayer: React.FC<SelectionLayerProps> = ({ stageRef }) => {
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const selectedIds = useUIStore((s) => s.selectedIds);
  const marqueeBox = useUIStore((s) => s.marqueeBox);
  const activeTool = useUIStore((s) => s.activeTool);

  useEffect(() => {
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (activeTool !== 'select' || selectedIds.length === 0) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const nodes = selectedIds
      .map((id) => stage.findOne(`#${id}`))
      .filter((node): node is Konva.Node => Boolean(node));

    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, activeTool, stageRef]);

  return (
    <Layer>
      <Transformer
        ref={transformerRef}
        rotateEnabled={true}
        borderStroke="#3b82f6"
        anchorStroke="#3b82f6"
        anchorFill="#ffffff"
        anchorSize={8}
        boundBoxFunc={(oldBox, newBox) => {
          if (Math.abs(newBox.width) < 8 || Math.abs(newBox.height) < 8) {
            return oldBox;
          }
          return newBox;
        }}
      />
      {marqueeBox && (
        <Rect
          x={marqueeBox.x}
          y={marqueeBox.y}
          width={marqueeBox.width}
          height={marqueeBox.height}
          fill="rgba(59, 130, 246, 0.1)"
          stroke="#3b82f6"
          strokeWidth={1}
          dash={[4, 4]}
          listening={false}
        />
      )}
    </Layer>
  );
};
