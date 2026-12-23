import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WORN_MODELS, type CharacterId } from '@roomate/content';
import { readBody } from '../../../../tools/garments/lib/skin.ts';
import { loadBody } from './clips/posedBody.testkit.ts';
import { floorOut } from './liftedStride.testkit.ts';

const ASSETS = resolve(import.meta.dirname, '../../public/assets');
/** Where a stride is looked at: eighths of the walk. */
const STEPS = 8;

describe('the dark floor inside a suit collar', () => {
  const wearers: readonly CharacterId[] = WORN_MODELS['full-suit']?.fits?.models ?? [];

  it.each(wearers)('stays inside the jacket while the %s stands and walks', async (id) => {
    const suit = await readBody(resolve(ASSETS, 'garments/full-suit.glb'));
    const wearer = await readBody(resolve(ASSETS, `raccoon/${id}.glb`));
    const posed = await loadBody(`/assets/raccoon/${id}.glb`);
    const walk = posed.own.find((clip) => clip.name === 'walk')?.seconds ?? 0;
    expect(walk).toBeGreaterThan(0);
    const steps = Array.from({ length: STEPS }, (_, i) => (i * walk) / STEPS);
    /* It stood 30 mm out behind the shoulders. A millimetre is less than a screen pixel. */
    expect(Math.max(...floorOut(suit, wearer, id, posed, 'idle', [0]))).toBeLessThan(0.001);
    expect(Math.max(...floorOut(suit, wearer, id, posed, 'walk', steps))).toBeLessThan(0.001);
  });
});
