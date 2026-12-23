/**
 * Moving things of several shapes and one material, written afresh every
 * frame and drawn in one call: the street's bicycles in their parts, what
 * passers-by have in their hands. As an instanced mesh a shape, each shape
 * in sight was a call of its own, however few of it there were.
 *
 * Whoever writes it leaves out what is off screen, so the batch does not
 * test each piece again.
 */

import { BatchedMesh, type BufferGeometry, Color, type Material, type Matrix4 } from 'three';

export interface KindBatch<K extends string> {
  readonly mesh: BatchedMesh;
  /** Starts a frame's list again. */
  readonly begin: () => void;
  /** Adds one. Past the capacity it is left out. */
  readonly put: (kind: K, matrix: Matrix4, colour?: Color) => void;
  /** Hides what the last frame had and this one does not. */
  readonly end: () => void;
  readonly dispose: () => void;
}

const WHITE = new Color('#ffffff');

/** The shapes are copied in; they stay the caller's to dispose. */
export function kindBatch<K extends string>(
  shapes: readonly (readonly [K, BufferGeometry])[],
  material: Material,
  capacity: number,
): KindBatch<K> {
  const corners = shapes.reduce((sum, [, g]) => sum + g.getAttribute('position').count, 0);
  const indices = shapes.reduce((sum, [, g]) => sum + (g.index?.count ?? 0), 0);
  const mesh = new BatchedMesh(capacity, corners, indices, material);
  mesh.perObjectFrustumCulled = false;
  mesh.sortObjects = false;
  mesh.frustumCulled = false;
  const ids = new Map(shapes.map(([kind, geometry]) => [kind, mesh.addGeometry(geometry)]));
  const kindAt: (K | null)[] = [];
  const first = shapes[0];
  for (let i = 0; i < capacity && first !== undefined; i += 1) {
    mesh.setVisibleAt(mesh.addInstance(ids.get(first[0]) ?? 0), false);
    kindAt.push(null);
  }
  /* Coloured from the start: a shader built before the first colour is built again after it. */
  mesh.setColorAt(0, WHITE);
  mesh.visible = false;
  let count = 0;
  let shown = 0;
  return {
    mesh,
    begin: () => {
      count = 0;
    },
    put: (kind, matrix, colour) => {
      const id = ids.get(kind);
      if (id === undefined || count >= capacity) return;
      /* Asked only when it changes: it makes the batch write its list again. */
      if (kindAt[count] !== kind) {
        mesh.setGeometryIdAt(count, id);
        kindAt[count] = kind;
      }
      mesh.setMatrixAt(count, matrix);
      if (colour !== undefined) mesh.setColorAt(count, colour);
      if (count >= shown) mesh.setVisibleAt(count, true);
      count += 1;
    },
    end: () => {
      for (let i = count; i < shown; i += 1) mesh.setVisibleAt(i, false);
      shown = count;
      mesh.visible = count > 0;
    },
    dispose: () => mesh.dispose(),
  };
}
