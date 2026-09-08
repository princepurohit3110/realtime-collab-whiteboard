import { applyOps, type BaseElement, type Op, type Scene } from '@collab/shared';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface SceneState {
  elements: Record<string, BaseElement>;
  setScene: (scene: Scene) => void;
  applyLocalOps: (ops: Op[], userId: string) => Op[];
  applyRemoteOps: (ops: Op[], userId: string) => void;
}

export const useSceneStore = create<SceneState>()(
  immer((set, get) => ({
    elements: {},

    setScene: (scene) => {
      set((state) => {
        state.elements = scene.elements;
      });
    },

    applyLocalOps: (ops, userId) => {
      const currentScene: Scene = { elements: get().elements };
      const { scene, inverseOps } = applyOps(currentScene, ops, {
        userId,
        timestamp: Date.now(),
      });
      set((state) => {
        state.elements = scene.elements;
      });
      return inverseOps;
    },

    applyRemoteOps: (ops, userId) => {
      const currentScene: Scene = { elements: get().elements };
      const { scene } = applyOps(currentScene, ops, {
        userId,
        timestamp: Date.now(),
      });
      set((state) => {
        state.elements = scene.elements;
      });
    },
  })),
);
