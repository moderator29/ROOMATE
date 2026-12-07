/**
 * Every raccoon with a model file is a shipped asset: if one breaks the model
 * contract the game loads a mis-scaled or mis-facing character, and no other
 * test notices. These assertions run against the files that actually ship.
 *
 * Two clip lists, because there are two kinds of raccoon. One a player can be
 * carries all ten clips the interaction catalogue names. One a player only
 * meets carries the four it actually plays — see `CONTRACT.metClips`.
 */

import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspectGlb, CONTRACT, type GlbReport } from './glb-contract.ts';
import { CHARACTERS } from '../../packages/content/src/characters.ts';

const REPO = resolve(import.meta.dirname, '../..');

const MODELS = CHARACTERS.filter((character) => character.model !== null).map((character) => ({
  id: character.id,
  path: resolve(REPO, 'apps/client/public', (character.model ?? '').replace(/^\//, '')),
  clips: character.playable ? CONTRACT.clips : CONTRACT.metClips,
}));

describe.each(MODELS)('$id.glb honours the model contract', ({ path, clips }) => {
  // Read once per file; every assertion below reads the same report.
  const report = async (): Promise<GlbReport> => inspectGlb(path);

  it('exists where the content package says it does', () => {
    expect(existsSync(path), `missing model: ${path}`).toBe(true);
  });

  it('stays inside the triangle and file size budgets', async () => {
    const r = await report();
    expect(r.triangles).toBeLessThanOrEqual(CONTRACT.maxTriangles);
    expect(r.fileSizeMb).toBeLessThanOrEqual(CONTRACT.maxFileSizeMb);
  });

  it('draws in one material with at most one 1024px texture', async () => {
    const r = await report();
    expect(r.materials).toBeLessThanOrEqual(CONTRACT.maxMaterials);
    expect(r.textures.length).toBeLessThanOrEqual(CONTRACT.maxTextures);
    for (const texture of r.textures) {
      expect(texture.width).toBeLessThanOrEqual(CONTRACT.maxTextureSize);
      expect(texture.height).toBeLessThanOrEqual(CONTRACT.maxTextureSize);
    }
  });

  it('keeps a skin, so the optimiser has not flattened the rig away', async () => {
    const r = await report();
    expect(r.skins).toBeGreaterThanOrEqual(1);
    expect(r.joints).toBeGreaterThan(0);
  });

  it('carries exactly the clips its tier blends, each with keyframes', async () => {
    const r = await report();
    expect([...r.clips].sort()).toEqual([...clips].sort());
    expect(r.emptyClips).toEqual([]);
  });

  it('faces +Z, so a yaw of 0 points the raccoon away from the camera', async () => {
    const r = await report();
    // Measured from the rig, not the art: the head's forward helper joint and
    // the shoulder axis have to agree, or the mesh has been rotated.
    expect(r.facingYawDeg).not.toBeNull();
    expect(Math.abs(r.facingYawDeg ?? 999)).toBeLessThanOrEqual(CONTRACT.facingToleranceDeg);
    expect(Math.abs((r.shoulderYawDeg ?? 0) - 90)).toBeLessThanOrEqual(CONTRACT.facingToleranceDeg);
  });
});
