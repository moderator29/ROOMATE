/**
 * The world outside a room keeps the two rules `surround.ts` is built on:
 * nothing taller than the floor stands between the camera and the room, and
 * every view stays inside a phone's budget (wave 47, TIER-027).
 */

import { describe, expect, it } from 'vitest';
import { VIEW_LIFE, type InteriorSetting, type ViewPhase } from '@roomate/content';
import { geometryFor } from './props/shapes.tsx';
import { groundLevel, inFront, surroundParts, type PlanBounds } from './surround.ts';

const FLAT: PlanBounds = { minX: 0, maxX: 12, minZ: 0, maxZ: 9 };
const VIEWS = ['town', 'boulevard', 'duplex-row', 'villas'] as const;
const PHASES: readonly ViewPhase[] = ['day', 'night'];

function settings(): InteriorSetting[] {
  const out: InteriorSetting[] = [];
  for (const view of VIEWS) {
    for (const street of ['north', 'south'] as const) {
      for (const storey of [0, 3, 12]) out.push({ storey, landmark: 'number-14', street, view });
    }
  }
  return out;
}

function triangles(setting: InteriorSetting, phase: ViewPhase): number {
  let total = 0;
  for (const part of surroundParts(FLAT, setting, phase)) {
    const geometry = geometryFor(part.shape);
    const count = geometry.index?.count ?? geometry.getAttribute('position').count;
    total += count / 3;
    geometry.dispose();
  }
  return total;
}

describe('the world outside a room', () => {
  it('has no kerb standing through the floor, which runs on past a ground-floor room', () => {
    for (const setting of settings().filter(
      ({ storey, street }) => storey === 0 && street === 'south',
    )) {
      const kerbs = surroundParts(FLAT, setting, 'day').filter(({ at }) =>
        inFront(FLAT, at[0], at[2]),
      );
      expect(kerbs.length).toBeGreaterThan(0);
      for (const { at, shape } of kerbs) {
        const geometry = geometryFor(shape);
        geometry.computeBoundingBox();
        expect(at[1] + (geometry.boundingBox?.max.y ?? 0)).toBeLessThan(0);
        geometry.dispose();
      }
    }
  });

  it('keeps everything in front of the room down on the ground', () => {
    for (const setting of settings()) {
      for (const phase of PHASES) {
        const ground = groundLevel(setting);
        for (const part of surroundParts(FLAT, setting, phase)) {
          const [x, y, z] = part.at;
          if (!inFront(FLAT, x, z)) continue;
          expect(
            y,
            `${setting.view ?? 'town'} ${setting.street} at ${String(x)},${String(z)}`,
          ).toBeLessThan(Math.max(ground + 1, 0.2));
        }
      }
    }
  });

  it('holds every view to the phone budget, at night as by day', () => {
    for (const setting of settings()) {
      for (const phase of PHASES) {
        expect(
          triangles(setting, phase),
          `${setting.view ?? 'town'}, storey ${String(setting.storey)}, ${phase}`,
        ).toBeLessThanOrEqual(VIEW_LIFE.budgetTriangles);
      }
    }
  });

  it('lights some windows across the road once it is dark, and none by day', () => {
    const setting: InteriorSetting = { storey: 3, landmark: 'number-14', street: 'north' };
    const glowing = (phase: ViewPhase): number =>
      surroundParts(FLAT, setting, phase).filter((part) => part.surface === 'glow').length;
    expect(glowing('day')).toBe(0);
    expect(glowing('night')).toBeGreaterThan(10);
  });

  it('parks cars and walks raccoons in every view', () => {
    for (const view of VIEWS) {
      const parts = surroundParts(
        FLAT,
        { storey: 3, landmark: 'number-14', street: 'north', view },
        'day',
      );
      const wheels = parts.filter(
        (part) => part.shape.form === 'cylinder' && part.colour === '#26282a',
      );
      expect(wheels.length, view).toBeGreaterThanOrEqual(8);
    }
  });
});
