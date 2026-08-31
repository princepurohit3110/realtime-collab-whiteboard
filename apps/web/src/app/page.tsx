'use client';

import { ArrowRight, Layers, Sparkles, Users } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

export default function HomePage() {
  const router = useRouter();
  const [boardInput, setBoardInput] = useState('');

  const handleCreate = () => {
    const id = nanoid(21);
    router.push(`/board/${id}`);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = boardInput.trim();
    if (!trimmed) return;
    const id = trimmed.includes('/board/')
      ? trimmed.split('/board/').pop() ?? trimmed
      : trimmed;
    router.push(`/board/${id}`);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-2xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium">
          <Sparkles size={14} /> Real-Time Collaborative Whiteboard
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
          Sketch, diagram &amp; collaborate live.
        </h1>

        <p className="text-slate-600 text-base sm:text-lg max-w-xl mx-auto">
          An Excalidraw-inspired infinite canvas with multi-user sync, live
          cursors, per-user undo/redo, and PNG/SVG export.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleCreate}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md transition-colors"
          >
            Create New Board <ArrowRight size={18} />
          </button>

          <form onSubmit={handleJoin} className="flex w-full sm:w-auto gap-2">
            <input
              type="text"
              value={boardInput}
              onChange={(e) => setBoardInput(e.target.value)}
              placeholder="Paste board ID or URL..."
              className="flex-1 sm:w-60 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
            >
              Join
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 text-left">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <Users className="text-blue-600 mb-2" size={20} />
            <h2 className="font-semibold text-slate-900 text-sm">Live Sync</h2>
            <p className="text-xs text-slate-500 mt-1">
              Optimistic updates with server-authoritative versioning and live
              remote cursors.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <Layers className="text-blue-600 mb-2" size={20} />
            <h2 className="font-semibold text-slate-900 text-sm">
              Infinite Canvas
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Pan, zoom, shapes, freehand strokes, sticky notes, and multi-select
              transforms.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <Sparkles className="text-blue-600 mb-2" size={20} />
            <h2 className="font-semibold text-slate-900 text-sm">
              Per-User Undo
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Undo and redo your own edits cleanly without reverting teammates.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
