'use client';

import type { BaseElement } from '@collab/shared';
import type Konva from 'konva';
import React from 'react';
import { Arrow, Ellipse, Group, Line, Rect, Text } from 'react-konva';
import { useSceneStore } from '@/store/sceneStore';
import { useUIStore } from '@/store/uiStore';
import { syncEngine } from '@/sync/syncEngine';

interface ElementNodeProps {
  el: BaseElement;
  isDraft?: boolean;
}

export const ElementShape: React.FC<ElementNodeProps> = React.memo(
  function ElementShape({ el, isDraft = false }) {
    const setEditingTextId = useUIStore((s) => s.setEditingTextId);
    const activeTool = useUIStore((s) => s.activeTool);
    const interactive = !isDraft && activeTool === 'select';

    const commonProps = {
      id: el.id,
      name: 'wb-element',
      x: el.x,
      y: el.y,
      rotation: el.rotation,
      opacity: el.opacity,
      listening: !isDraft,
      perfectDrawEnabled: false,
      onTransformEnd: (evt: Konva.KonvaEventObject<Event>) => {
        if (!interactive) return;
        const node = evt.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);

        syncEngine.submitOps([
          {
            t: 'update',
            id: el.id,
            props: {
              x: node.x(),
              y: node.y(),
              width: Math.max(8, el.width * scaleX),
              height: Math.max(8, el.height * scaleY),
              rotation: node.rotation(),
            },
            version: el.version,
          },
        ]);
      },
    };

    const fill = el.fillColor === 'transparent' ? undefined : el.fillColor;

    switch (el.type) {
      case 'rect':
        return (
          <Rect
            {...commonProps}
            width={el.width}
            height={el.height}
            stroke={el.strokeColor}
            strokeWidth={el.strokeWidth}
            fill={fill}
            cornerRadius={4}
          />
        );

      case 'ellipse':
        return (
          <Ellipse
            {...commonProps}
            x={el.x + el.width / 2}
            y={el.y + el.height / 2}
            radiusX={Math.max(2, el.width / 2)}
            radiusY={Math.max(2, el.height / 2)}
            stroke={el.strokeColor}
            strokeWidth={el.strokeWidth}
            fill={fill}
            onTransformEnd={(evt) => {
              if (!interactive) return;
              const node = evt.target;
              const scaleX = node.scaleX();
              const scaleY = node.scaleY();
              node.scaleX(1);
              node.scaleY(1);
              const nextW = Math.max(8, el.width * scaleX);
              const nextH = Math.max(8, el.height * scaleY);
              syncEngine.submitOps([
                {
                  t: 'update',
                  id: el.id,
                  props: {
                    x: node.x() - nextW / 2,
                    y: node.y() - nextH / 2,
                    width: nextW,
                    height: nextH,
                    rotation: node.rotation(),
                  },
                  version: el.version,
                },
              ]);
            }}
          />
        );

      case 'line':
        return (
          <Line
            {...commonProps}
            points={el.points ?? [0, 0, el.width, el.height]}
            stroke={el.strokeColor}
            strokeWidth={el.strokeWidth}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={12}
          />
        );

      case 'arrow':
        return (
          <Arrow
            {...commonProps}
            points={el.points ?? [0, 0, el.width, el.height]}
            stroke={el.strokeColor}
            fill={el.strokeColor}
            strokeWidth={el.strokeWidth}
            pointerLength={10}
            pointerWidth={10}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={12}
          />
        );

      case 'freehand':
        return (
          <Line
            {...commonProps}
            points={el.points ?? [0, 0]}
            stroke={el.strokeColor}
            strokeWidth={el.strokeWidth}
            tension={0.4}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={12}
          />
        );

      case 'text':
        return (
          <Text
            {...commonProps}
            width={Math.max(60, el.width)}
            text={el.content ?? ''}
            fontSize={el.fontSize ?? 20}
            fill={el.strokeColor}
            onDblClick={() => setEditingTextId(el.id)}
          />
        );

      case 'sticky':
        return (
          <Group
            {...commonProps}
            width={el.width}
            height={el.height}
            onDblClick={() => setEditingTextId(el.id)}
          >
            <Rect
              width={el.width}
              height={el.height}
              fill={fill ?? '#fef08a'}
              stroke={el.strokeColor}
              strokeWidth={1.5}
              cornerRadius={6}
              shadowColor="rgba(15, 23, 42, 0.14)"
              shadowBlur={8}
              shadowOffsetY={3}
            />
            <Text
              x={12}
              y={12}
              width={Math.max(20, el.width - 24)}
              height={Math.max(20, el.height - 24)}
              text={el.content ?? ''}
              fontSize={el.fontSize ?? 16}
              fill="#0f172a"
            />
          </Group>
        );
    }
  },
);

export const ElementRenderer: React.FC<{ id: string }> = React.memo(
  function ElementRenderer({ id }) {
    const el = useSceneStore((s) => s.elements[id]);
    if (!el || el.isDeleted) return null;
    return <ElementShape el={el} />;
  },
);
