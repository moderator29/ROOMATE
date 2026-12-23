/**
 * A raccoon goes through his frames. On 22 December one wrong name in the
 * rig's frame stopped every raccoon in the game from being drawn, and every
 * test passed: each asks one of the rig's parts, and none ran the whole.
 * This mounts the real rig on a shipped model, without a screen, and turns
 * its clock.
 */

import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CHARACTERS, GLASSHOUSE, type CharacterId } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import type * as Drei from '@react-three/drei';
import { loadFile } from './clips/posedBody.testkit.ts';
import type { Motion } from './motion.ts';
import { played, standIn } from './wholeRig.testkit.ts';

const files = vi.hoisted(() => new Map<string, unknown>());
/* The files come off the disk; everything else is the game's own. */
vi.mock('@react-three/drei', async (load) => {
  const real = await load<typeof Drei>();
  const useGLTF = Object.assign((url: string) => files.get(url), { preload: () => undefined });
  return { ...real, useGLTF };
});
vi.mock('../perf/characterLod.ts', () => ({ useCharacterLods: () => undefined }));

const { CharacterRig } = await import('./CharacterRig.tsx');

const WHO: CharacterId = 'freeloader';

describe('the rig, whole', () => {
  beforeAll(async () => {
    standIn();
    const url = CHARACTERS.find(({ id }) => id === WHO)?.model ?? null;
    if (url === null) throw new Error('he has no model');
    files.set(url, await loadFile(url));
  }, 60_000);

  const sofa = GLASSHOUSE.objects.find(({ id }) => id === 'sofa-long');
  const still = { x: 2, z: 3, facing: 0, speed: 0, action: null } as const;
  it.each<[string, Motion]>([
    ['stood, looking at somebody', { ...still, lookAt: { x: 4, y: 1, z: 3 } }],
    ['walking', { ...still, speed: 1.2 }],
    ['talking', { ...still, clip: 'talk', talk: 0.5 }],
    ['sat down', { ...still, rest: (sofa && restFrameFor(sofa, 'sit', 0)) ?? null }],
  ])('draws him %s', async (_, motion) => {
    const { scene } = await played(CharacterRig, WHO, motion, 1);
    const seen: THREE.SkinnedMesh[] = [];
    scene.updateMatrixWorld(true);
    scene.traverseVisible((node) => {
      if (node instanceof THREE.SkinnedMesh) seen.push(node as THREE.SkinnedMesh);
    });
    expect(seen.length, 'bodies in the scene').toBeGreaterThan(0);
    const box = new THREE.Box3();
    for (const mesh of seen) box.expandByObject(mesh, true);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y, 'he takes up room').toBeGreaterThan(0.5);
    expect(size.y).toBeLessThan(2.5);
  });
});
