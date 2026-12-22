import { describe, expect, it } from 'vitest';
import { SkinnedMesh } from 'three';
import { CHARACTERS } from '@roomate/content';
import { loadFile } from './clips/posedBody.testkit.ts';
import { markFur } from './furLife.ts';
import { bindPlace, mendWeights } from './tailWeights.ts';

/** Radians: a tail swung well out, as on a turn at a run. */
const SWUNG = 0.8;

describe('a swinging tail', () => {
  it('bends along its fur: no triangle at the root takes the whole swing', async () => {
    for (const character of CHARACTERS) {
      if (character.model === null) continue;
      const { scene } = await loadFile(character.model);
      mendWeights(scene);
      scene.traverse((node) => {
        if (!(node instanceof SkinnedMesh)) return;
        const mesh = node as SkinnedMesh;
        const hips = bindPlace(mesh, /Hips$/);
        const index = mesh.geometry.index;
        if (hips === null || index === null) return;
        const { pivot, height } = markFur(mesh.geometry, hips, bindPlace(mesh, /Head$/));
        if (pivot === null) return;
        const position = mesh.geometry.getAttribute('position');
        const fur = mesh.geometry.getAttribute('roomateFur');
        const swung = (i: number): readonly [number, number, number] => {
          const turn = SWUNG * fur.getZ(i);
          const [x, z] = [position.getX(i) - pivot.x, position.getZ(i) - pivot.z];
          return [
            Math.cos(turn) * x + Math.sin(turn) * z,
            position.getY(i),
            -Math.sin(turn) * x + Math.cos(turn) * z,
          ];
        };
        let worst = 0;
        for (let k = 0; k < index.count; k += 1) {
          const a = index.getX(k);
          const b = index.getX(k % 3 === 2 ? k - 2 : k + 1);
          if (fur.getZ(a) + fur.getZ(b) === 0) continue;
          const [p, q] = [swung(a), swung(b)];
          const now = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          const was = Math.hypot(
            position.getX(a) - position.getX(b),
            position.getY(a) - position.getY(b),
            position.getZ(a) - position.getZ(b),
          );
          worst = Math.max(worst, (now - was) / height);
        }
        /* The Boss's tore open by 0.09 of his height, the Influencer's by 0.13. */
        expect(worst, character.id).toBeLessThan(0.05);
      });
    }
  });
});
