/**
 * Every model file the game ships is a shipped asset: if one breaks the model
 * contract the game loads a mis-scaled or mis-facing character, and no other
 * test notices. These assertions run against the files that actually ship.
 *
 * One clip list for every character. The founder, 9 December: every character
 * moves with the same flow in the entire game, so a raccoon you only meet
 * carries the same ten clips as one you play — and so, since 10 December, do
 * the townsfolk and the dog who fill the street beside them. They are held to
 * exactly the same contract here because that is the whole claim being made
 * about them: one pipeline, one fidelity, not two products stapled together.
 */

import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspectGlb, CONTRACT, type GlbReport } from './glb-contract.ts';
import { LIFE_ACTIONS, LIFE_CAST } from './plan.ts';
import { CHARACTERS } from '../../packages/content/src/characters.ts';
import {
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
  CROWD_MODEL_SPECIES,
} from '../../packages/content/src/city/crowd.ts';

const REPO = resolve(import.meta.dirname, '../..');
const PUBLIC = resolve(REPO, 'apps/client/public');

const cast = CHARACTERS.filter((character) => character.model !== null).map((character) => ({
  id: character.id,
  path: resolve(PUBLIC, (character.model ?? '').replace(/^\//, '')),
}));

/** The street's own people, who are nobody's playable character. */
const city = CROWD_MODEL_IDS.filter(
  (id) => !CHARACTERS.some((character) => character.id === id),
).map((id) => ({
  id,
  path: resolve(PUBLIC, `${CROWD_MODEL_DIR[CROWD_MODEL_SPECIES[id]].replace(/^\//, '')}/${id}.glb`),
}));

const MODELS = [...cast, ...city];

/** The cast that also carries the day-in-the-flat clips (`add-life-clips.ts`). */
const LIFE: ReadonlySet<string> = new Set(LIFE_CAST);

describe.each(MODELS)('$id honours the model contract', ({ id, path }) => {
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

  it('carries all ten clips every character blends, each with keyframes', async () => {
    const r = await report();
    const life = LIFE.has(id) ? LIFE_ACTIONS.map((action) => action.clip) : [];
    expect([...r.clips].sort()).toEqual([...CONTRACT.clips, ...life].sort());
    expect(r.emptyClips).toEqual([]);
  });

  it('faces +Z, so a yaw of 0 points the character away from the camera', async () => {
    const r = await report();
    // Measured from the rig, not the art: the head's forward helper joint and
    // the shoulder axis have to agree, or the mesh has been rotated.
    expect(r.facingYawDeg).not.toBeNull();
    expect(Math.abs(r.facingYawDeg ?? 999)).toBeLessThanOrEqual(CONTRACT.facingToleranceDeg);
    expect(Math.abs((r.shoulderYawDeg ?? 0) - 90)).toBeLessThanOrEqual(CONTRACT.facingToleranceDeg);
  });
});
