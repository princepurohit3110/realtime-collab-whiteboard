'use client';

import React from 'react';
import { Group, Label, Layer, Path, Tag, Text } from 'react-konva';
import { usePresenceStore } from '@/store/presenceStore';
import { useUIStore } from '@/store/uiStore';

export const CursorsLayer: React.FC = React.memo(function CursorsLayer() {
  const remoteUsers = usePresenceStore((s) => s.remoteUsers);
  const zoom = useUIStore((s) => s.zoom);
  const invScale = 1 / zoom;

  const usersWithCursors = Object.values(remoteUsers).filter((u) => u.cursor !== null);

  return (
    <Layer listening={false}>
      {usersWithCursors.map((user) => {
        if (!user.cursor) return null;
        return (
          <Group
            key={user.userId}
            x={user.cursor.x}
            y={user.cursor.y}
            scaleX={invScale}
            scaleY={invScale}
          >
            <Path
              data="M0,0 L0,16 L4.5,12.5 L8,19 L10.5,17.8 L7,11.2 L12.5,11.2 Z"
              fill={user.color}
              stroke="#ffffff"
              strokeWidth={1}
            />
            <Label x={12} y={14}>
              <Tag fill={user.color} cornerRadius={4} />
              <Text
                text={user.name}
                fontSize={12}
                padding={4}
                fill="#ffffff"
                fontFamily="sans-serif"
              />
            </Label>
          </Group>
        );
      })}
    </Layer>
  );
});
