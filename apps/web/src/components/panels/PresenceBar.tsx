'use client';

import { Check, Share2, Wifi, WifiOff } from 'lucide-react';
import React, { useState } from 'react';
import { usePresenceStore } from '@/store/presenceStore';

export const PresenceBar: React.FC = () => {
  const localUser = usePresenceStore((s) => s.localUser);
  const remoteUsers = usePresenceStore((s) => s.remoteUsers);
  const connectionStatus = usePresenceStore((s) => s.connectionStatus);
  const [copied, setCopied] = useState(false);

  const allUsers = [localUser, ...Object.values(remoteUsers)];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed top-4 right-4 z-20 flex items-center gap-2 bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-lg px-3 py-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium">
        {connectionStatus === 'connected' ? (
          <Wifi size={14} className="text-emerald-600" />
        ) : (
          <WifiOff size={14} className="text-amber-500" />
        )}
        <span className="text-slate-600 capitalize hidden sm:inline">
          {connectionStatus}
        </span>
      </div>

      <div className="w-px h-5 bg-slate-200" />

      <div className="flex -space-x-1.5">
        {allUsers.slice(0, 6).map((u) => (
          <div
            key={u.userId}
            title={u.userId === localUser.userId ? `${u.name} (You)` : u.name}
            style={{ backgroundColor: u.color }}
            className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-[11px] font-bold text-white shadow-sm"
          >
            {u.name.slice(0, 2).toUpperCase()}
          </div>
        ))}
        {allUsers.length > 6 && (
          <div className="w-7 h-7 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[10px] font-semibold text-slate-700">
            +{allUsers.length - 6}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={copyLink}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
      >
        {copied ? <Check size={14} /> : <Share2 size={14} />}
        <span>{copied ? 'Copied' : 'Share'}</span>
      </button>
    </div>
  );
};
