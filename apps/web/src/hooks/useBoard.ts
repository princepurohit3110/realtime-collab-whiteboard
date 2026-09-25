import { useEffect } from 'react';
import { syncEngine } from '@/sync/syncEngine';

export function useBoard(boardId: string): void {
  useEffect(() => {
    syncEngine.connect(boardId);
    return () => {
      syncEngine.disconnect();
    };
  }, [boardId]);
}
