'use client';

import type Konva from 'konva';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import React, { useRef } from 'react';
import { PresenceBar } from '@/components/panels/PresenceBar';
import { PropertiesPanel } from '@/components/panels/PropertiesPanel';
import { Toolbar } from '@/components/toolbar/Toolbar';
import { useBoard } from '@/hooks/useBoard';
import { useHotkeys } from '@/hooks/useHotkeys';

const CanvasStage = dynamic(
  () => import('@/components/canvas/CanvasStage').then((m) => m.CanvasStage),
  { ssr: false },
);

export default function BoardPage() {
  const params = useParams<{ id: string }>();
  const boardId = params?.id ?? 'default';
  const stageRef = useRef<Konva.Stage | null>(null);

  useBoard(boardId);
  useHotkeys();

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      <Toolbar />
      <PresenceBar />
      <PropertiesPanel stageRef={stageRef} />
      <CanvasStage stageRef={stageRef} />
    </div>
  );
}
