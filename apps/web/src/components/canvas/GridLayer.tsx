'use client';

import React, { useMemo } from 'react';
import { Circle, Layer } from 'react-konva';
import { useUIStore } from '@/store/uiStore';

const GRID_SPACING = 32;

export const GridLayer: React.FC = React.memo(function GridLayer() {
  const pan = useUIStore((s) => s.pan);
  const zoom = useUIStore((s) => s.zoom);
  const stageSize = useUIStore((s) => s.stageSize);

  const dots = useMemo(() => {
    if (zoom < 0.35) return [];

    const startWorldX = Math.floor(-pan.x / zoom / GRID_SPACING) * GRID_SPACING;
    const startWorldY = Math.floor(-pan.y / zoom / GRID_SPACING) * GRID_SPACING;
    const endWorldX = (-pan.x + stageSize.width) / zoom + GRID_SPACING;
    const endWorldY = (-pan.y + stageSize.height) / zoom + GRID_SPACING;

    const result: Array<{ x: number; y: number }> = [];
    for (let wx = startWorldX; wx <= endWorldX; wx += GRID_SPACING) {
      for (let wy = startWorldY; wy <= endWorldY; wy += GRID_SPACING) {
        result.push({ x: wx, y: wy });
      }
    }
    return result;
  }, [pan.x, pan.y, zoom, stageSize.width, stageSize.height]);

  return (
    <Layer listening={false}>
      {dots.map((d, idx) => (
        <Circle
          key={idx}
          x={d.x}
          y={d.y}
          radius={1 / zoom}
          fill="#cbd5e1"
          perfectDrawEnabled={false}
        />
      ))}
    </Layer>
  );
});
