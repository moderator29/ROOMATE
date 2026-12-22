/**
 * The flatmates' ways over the street are the walking guide's own. The guide is
 * too slow to ask on a phone, so its answers are kept in content
 * (`outings/paths.ts`), and this holds the two together.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';
import {
  ERRANDS,
  HOME_UNIT,
  KERB,
  MOVEMENT,
  OUTING_PATHS,
  SEED_DISTRICT,
  SHIFT_OUTINGS,
  WORKPLACES,
  type OutingPath,
} from '@roomate/content';
import { footRoute, isWalkable } from '@roomate/sim';
import { DOORS } from '../../map/registry.ts';
import { guideArea, guidePlan, spotOf } from '../../nav/areas.ts';
import { groundOf } from '../../nav/groundY.ts';
import { poseAlong } from './matePath.ts';

const PLACES = [
  ...new Set([
    ...ERRANDS.map(({ place }) => place),
    ...SHIFT_OUTINGS.flatMap(
      ({ workplaceId }) => WORKPLACES.find(({ id }) => id === workplaceId)?.placeId ?? [],
    ),
  ]),
].sort();
const round = (value: number): number => Math.round(value * 100) / 100 + 0;

/** What the guide says today. */
function guided(place: string): OutingPath {
  const plan = guidePlan(SEED_DISTRICT);
  const from = spotOf(HOME_UNIT);
  const to = spotOf(place);
  if (plan === null || from === null || to?.area !== SEED_DISTRICT)
    throw new Error(`no street to ${place}`);
  const route = footRoute(plan.walk, from.at, to.at);
  const last = route?.points.at(-1);
  if (route === null || last === undefined) throw new Error(`no way to ${place}`);
  /* At a counter or a door he looks at it. The square's stands in its middle. */
  const { x, z } = DOORS.get(place) ?? last;
  return {
    metres: round(route.metres),
    facing: round(Math.atan2(x - last.x, z - last.z)),
    points: route.points.map((point) => [round(point.x), round(point.z)] as const),
  };
}

const FILE = fileURLToPath(
  new URL('../../../../../packages/content/src/outings/paths.ts', import.meta.url),
);

if (process.env['OUTING_PATHS'] === 'write') {
  it('writes the paths again', async () => {
    const source = readFileSync(FILE, 'utf8');
    const start = source.indexOf('export const OUTING_PATHS');
    const table = Object.fromEntries(PLACES.map((place) => [place, guided(place)]));
    const text = `${source.slice(0, start)}export const OUTING_PATHS: Readonly<Record<string, OutingPath>> = ${JSON.stringify(table)};\n`;
    const options = await resolveConfig(FILE);
    writeFileSync(FILE, await format(text, { ...options, filepath: FILE }));
  });
} else {
  describe('the way a flatmate goes', () => {
    it('is the way the guide would send the player today', () => {
      expect(Object.keys(OUTING_PATHS).sort()).toEqual(PLACES);
      for (const place of PLACES) expect(OUTING_PATHS[place], place).toEqual(guided(place));
    });

    it('keeps to walkable ground, and to the pavement for more than half of it', () => {
      const height = groundOf(SEED_DISTRICT);
      const solid = guideArea(SEED_DISTRICT)?.solid;
      if (solid === undefined) throw new Error('no street');
      for (const [place, path] of Object.entries(OUTING_PATHS)) {
        const steps = Math.ceil(path.metres / 0.5);
        let onRoad = 0;
        for (let k = 0; k <= steps; k += 1) {
          const { x, z } = poseAlong(path, k / steps, false);
          expect(isWalkable(x, z, MOVEMENT.radius * 0.6, solid), `${place} ${String(k)}`).toBe(
            true,
          );
          if (height(x, z) < KERB.height / 2) onRoad += 1;
        }
        expect(onRoad / steps, place).toBeLessThan(0.5);
      }
    });
  });
}
