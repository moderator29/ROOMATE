import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { arrivesLate } from './models.js';

const byId = (id: string) => {
  const found = FLAT_3B.objects.find((one) => one.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('arrivesLate', () => {
  it('keeps what the player sits, sleeps and cooks on in the first load', () => {
    for (const id of ['sofa', 'bed-a', 'bed-c', 'fridge', 'cooker', 'counter']) {
      expect(arrivesLate(byId(id)), id).toBe(false);
    }
  });

  it('sends the dressing after the player is in', () => {
    for (const id of [
      'plant-study',
      'sofa-terrace',
      'armchair-terrace',
      'palm-terrace-2',
      'fan-living',
      'pendant-dining',
      'lamp',
      'downlight-1',
      'picture-living',
    ]) {
      expect(arrivesLate(byId(id)), id).toBe(true);
    }
  });
});
