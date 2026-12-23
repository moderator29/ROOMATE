/** Everybody on the street is one of our raccoons, and the right one. */

import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CROWD_CASTING_KEEPERS,
  CROWD_MODEL_IDS,
  CROWD_CASTING_BY_ROLE,
  isFlatmate,
  type CrowdModelId,
} from '@roomate/content';
import { castAvoiding, castFor, farUrl, nearUrl } from './crowdCasting.ts';

/** A street's worth of citizen ids, spelled the way the simulation spells them. */
const PEOPLE = Array.from({ length: 600 }, (_, i) => `citizen-${i.toString().padStart(3, '0')}`);

const ROLES = [undefined, 'early-shift', 'stall-trade', 'desk-hours', 'night-round'] as const;

const PUBLIC = new URL('../../../public/assets/', import.meta.url);

describe('who the street is made of', () => {
  it('is all raccoons, whatever they do, and every one of them has his files', () => {
    const models = new Set([
      ...CROWD_MODEL_IDS,
      ...Object.values(CROWD_CASTING_BY_ROLE).flatMap((role) => role.map((one) => one.model)),
      ...PEOPLE.map((id, i) => castFor(id, ROLES[i % ROLES.length])),
    ]);
    for (const model of models) {
      expect(nearUrl(model)).toBe(`/assets/raccoon/${model}.glb`);
      for (const url of [nearUrl(model), farUrl(model)])
        expect(existsSync(new URL(`.${url.slice('/assets'.length)}`, PUBLIC)), url).toBe(true);
    }
  });

  /* The Freeloader stood at the airport gate behind the Freeloader (22 December). */
  it('is never somebody the player lives with, on the pavement or behind a counter', () => {
    const roles = [undefined, ...Object.keys(CROWD_CASTING_BY_ROLE)];
    const everybody = roles.flatMap((role) =>
      PEOPLE.flatMap((id) => {
        const first = castFor(id, role);
        return [first, castAvoiding(id, role, new Set<CrowdModelId>([first]))];
      }),
    );
    const strangers = new Set([...everybody, ...Object.values(CROWD_CASTING_KEEPERS)]);
    expect([...strangers].filter(isFlatmate)).toEqual([]);
  });

  it('ships no body that is not a raccoon', () => {
    const files = readdirSync(PUBLIC, { recursive: true }).map(String);
    expect(files.filter((file) => /townsfolk|human/.test(file))).toEqual([]);
  });

  it('gives the same person the same figure every time they pass', () => {
    for (const id of PEOPLE.slice(0, 50)) {
      expect(castFor(id, 'desk-hours')).toBe(castFor(id, 'desk-hours'));
    }
  });

  it('keeps the named keepers behind their own counters', () => {
    for (const [keeper, model] of Object.entries(CROWD_CASTING_KEEPERS)) {
      expect(castFor(`keeper-${keeper}`, 'stall-trade')).toBe(model);
      expect(castAvoiding(`keeper-${keeper}`, 'stall-trade', new Set([model]))).toBe(model);
    }
  });

  it('is somebody else when a neighbour is already that raccoon', () => {
    for (const id of PEOPLE.slice(0, 120)) {
      const first = castFor(id, 'desk-hours');
      expect(castAvoiding(id, 'desk-hours', new Set([first]))).not.toBe(first);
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
