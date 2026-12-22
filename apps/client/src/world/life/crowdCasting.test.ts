/**
 * The street is mixed, and provably so.
 *
 * `docs/DIRECTIVE.md` §1.1 — "a street with only raccoons on it is
 * unfinished" — was true in the data and false on the screen for two days:
 * `CROWD_KINDS` said three quarters of the city was not a raccoon while
 * every model the renderer could cast was one. That gap is the thing these
 * tests exist to stop coming back, so they check the species a person is
 * actually drawn as rather than the weights in the table.
 */

import { describe, expect, it } from 'vitest';
import {
  CROWD_CASTING_KEEPERS,
  CROWD_MODEL_IDS,
  CROWD_MODEL_SPECIES,
  CROWD_SPECIES_WEIGHTS,
  type CrowdModelId,
  type CrowdSpecies,
} from '@roomate/content';
import { castAvoiding, castFor, farUrl, modelsOf, nearUrl, speciesFor } from './crowdCasting.ts';

/** A street's worth of citizen ids, spelled the way the simulation spells them. */
const PEOPLE = Array.from({ length: 600 }, (_, i) => `citizen-${i.toString().padStart(3, '0')}`);

const ROLES = [undefined, 'early-shift', 'stall-trade', 'desk-hours', 'night-round'] as const;

function shareOf(species: CrowdSpecies, cast: readonly CrowdModelId[]): number {
  return cast.filter((model) => CROWD_MODEL_SPECIES[model] === species).length / cast.length;
}

describe('who the street is made of', () => {
  const cast = PEOPLE.map((id, i) => castFor(id, ROLES[i % ROLES.length]));

  it('draws every species the weights ask for, in roughly those shares', () => {
    const total = Object.values(CROWD_SPECIES_WEIGHTS).reduce((sum, w) => sum + w, 0);
    for (const species of ['raccoon', 'townsfolk'] as const) {
      const wanted = CROWD_SPECIES_WEIGHTS[species] / total;
      /* A hash is not a shuffler: five points of slack over six hundred. */
      expect(Math.abs(shareOf(species, cast) - wanted)).toBeLessThan(0.05);
    }
  });

  it('is all raccoons (the founder, 16 December)', () => {
    expect(shareOf('raccoon', cast)).toBe(1);
  });

  it('casts everybody as a model of the species they are', () => {
    for (const [i, id] of PEOPLE.entries()) {
      const model = castFor(id, ROLES[i % ROLES.length]);
      expect(CROWD_MODEL_SPECIES[model], `${id} is drawn as ${model}`).toBe(speciesFor(id));
    }
  });

  it('gives the same person the same figure every time they pass', () => {
    for (const id of PEOPLE.slice(0, 50)) {
      expect(castFor(id, 'desk-hours')).toBe(castFor(id, 'desk-hours'));
      expect(speciesFor(id)).toBe(speciesFor(id));
    }
  });

  it('keeps the named keepers behind their own counters', () => {
    for (const [keeper, model] of Object.entries(CROWD_CASTING_KEEPERS)) {
      expect(castFor(`keeper-${keeper}`, 'stall-trade')).toBe(model);
      expect(castAvoiding(`keeper-${keeper}`, 'stall-trade', new Set([model]))).toBe(model);
    }
  });

  it('stays inside a species when it steps round a neighbour', () => {
    for (const id of PEOPLE.slice(0, 120)) {
      const species = speciesFor(id);
      const first = castFor(id, 'desk-hours');
      const again = castAvoiding(id, 'desk-hours', new Set([first]));
      expect(CROWD_MODEL_SPECIES[again]).toBe(species);
      /* A species with more than one model always has somewhere else to go. */
      if (modelsOf(species).length > 1) expect(again).not.toBe(first);
    }
  });
});

describe('where a model is fetched from', () => {
  it('sends each species to its own folder, near and far', () => {
    for (const model of CROWD_MODEL_IDS) {
      const folder = CROWD_MODEL_SPECIES[model] === 'raccoon' ? 'raccoon' : 'city';
      expect(nearUrl(model)).toBe(`/assets/${folder}/${model}.glb`);
      expect(farUrl(model)).toBe(`/assets/${folder}/crowd/${model}.glb`);
    }
  });
});

describe('the shopkeeper in his apron', () => {
  it('keeps a counter, and is never a passer-by standing beside one', () => {
    const roles = [undefined, 'early-shift', 'stall-trade', 'desk-hours', 'odd-jobs', 'late-trade'];
    for (const role of [...roles, 'long-shift', 'night-round', 'small-hours'])
      for (let i = 0; i < 400; i += 1) {
        const id = `citizen-${String(i)}`;
        expect(castFor(id, role)).not.toBe('shopkeeper');
        expect(castAvoiding(id, role, new Set([castFor(id, role)]))).not.toBe('shopkeeper');
      }
    expect(castFor('keeper-mirek', undefined)).toBe('shopkeeper');
  });
});
