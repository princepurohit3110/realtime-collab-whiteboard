import { describe, expect, it } from 'vitest';
import {
  applyOp,
  applyOps,
  generateKeyBetween,
  type BaseElement,
  type Op,
  type Scene,
} from '../index.js';

function makeRect(id: string, overrides: Partial<BaseElement> = {}): BaseElement {
  return {
    id,
    type: 'rect',
    x: 100,
    y: 100,
    width: 120,
    height: 80,
    rotation: 0,
    strokeColor: '#1e293b',
    fillColor: 'transparent',
    strokeWidth: 2,
    opacity: 1,
    zIndex: 'a0',
    version: 1,
    updatedBy: 'user-a',
    updatedAt: 1000,
    isDeleted: false,
    ...overrides,
  };
}

describe('applyOp', () => {
  it('adds an element and produces a delete inverse op', () => {
    const empty: Scene = { elements: {} };
    const rect = makeRect('r1');
    const res = applyOp(empty, { t: 'add', el: rect });

    expect(res.applied).toBe(true);
    expect(res.scene.elements['r1']).toEqual(rect);
    expect(res.inverseOps).toEqual([{ t: 'delete', id: 'r1', version: 1 }]);
  });

  it('merges concurrent property-level updates without overwriting unrelated fields', () => {
    let scene: Scene = { elements: { r1: makeRect('r1', { version: 3 }) } };

    // User A updates x (base v3)
    scene = applyOp(scene, {
      t: 'update',
      id: 'r1',
      props: { x: 200 },
      version: 3,
    }).scene;
    expect(scene.elements['r1']?.x).toBe(200);
    expect(scene.elements['r1']?.version).toBe(4);

    // User B updates y (base v3 arriving after step 1)
    scene = applyOp(scene, {
      t: 'update',
      id: 'r1',
      props: { y: 300 },
      version: 3,
    }).scene;
    expect(scene.elements['r1']?.x).toBe(200);
    expect(scene.elements['r1']?.y).toBe(300);
    expect(scene.elements['r1']?.version).toBe(5);
  });

  it('tombstones on delete and ignores subsequent updates', () => {
    let scene: Scene = { elements: { r1: makeRect('r1', { version: 5 }) } };

    const delRes = applyOp(scene, { t: 'delete', id: 'r1', version: 5 });
    expect(delRes.applied).toBe(true);
    expect(delRes.scene.elements['r1']?.isDeleted).toBe(true);
    expect(delRes.scene.elements['r1']?.version).toBe(6);

    const lateUpdate = applyOp(delRes.scene, {
      t: 'update',
      id: 'r1',
      props: { x: 999 },
      version: 6,
    });
    expect(lateUpdate.applied).toBe(false);
    expect(lateUpdate.scene.elements['r1']?.x).toBe(100);
    expect(lateUpdate.scene.elements['r1']?.isDeleted).toBe(true);
  });

  it('reorders zIndex using fractional indexing', () => {
    const a = generateKeyBetween(null, null);
    const b = generateKeyBetween(a, null);
    const mid = generateKeyBetween(a, b);
    expect(a < mid && mid < b).toBe(true);

    const scene: Scene = { elements: { r1: makeRect('r1', { zIndex: a }) } };
    const res = applyOp(scene, { t: 'reorder', id: 'r1', zIndex: mid, version: 1 });
    expect(res.applied).toBe(true);
    expect(res.scene.elements['r1']?.zIndex).toBe(mid);
  });

  it('converges identically when both clients apply the same server-ordered ops', () => {
    const ops: Op[] = [
      { t: 'add', el: makeRect('r1', { zIndex: 'V' }) },
      { t: 'add', el: makeRect('r2', { zIndex: 'W', x: 10, y: 20 }) },
      { t: 'update', id: 'r1', props: { x: 250 }, version: 1 },
      { t: 'update', id: 'r2', props: { fillColor: '#3b82f6' }, version: 1 },
      { t: 'delete', id: 'r2', version: 2 },
    ];

    const clientA = applyOps({ elements: {} }, ops, { timestamp: 5000 });
    const clientB = applyOps({ elements: {} }, ops, { timestamp: 5000 });
    expect(clientA.scene).toEqual(clientB.scene);
  });
});
