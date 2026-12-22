/**
 * One light for every place out of doors: no scene hands the clock itself to
 * the sky. `lightHour` (`world/winter/light.ts`) is the hour the light thinks
 * it is by season; a place that skips it is in daylight while Market Row is
 * in the dark. Review pages and stages, which are asked for an hour, may.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const WORLD = fileURLToPath(new URL('../../apps/client/src/world', import.meta.url));

const LIT = /<(DistrictLight|SkyDome|SeaEnvironment|SeaSky|CoastLight|CityPost|RenderFoundation)\b/;
const TIMED = /\b(lightHour|winterSky)\(/;
/** Handed the light's hour by the scene that mounts them. */
const PARTS = new Set(['sea/SeaSky.tsx', 'mall/MallLook.tsx']);
const REVIEW = /(^|\/)(harness|preview|recs)\/|Harness\.tsx$|Preview\.tsx$/;

/** What whoever merges a new place has to write. */
const WRITE = `This place hands the raw clock to its sky. Write
  const hours = lightHour(minuteOfDay / 60);
with
  import { lightHour } from '../winter/light.ts';
`;

const scenes = readdirSync(WORLD, { recursive: true, encoding: 'utf8' }).filter(
  (file) => file.endsWith('.tsx') && !REVIEW.test(file) && !PARTS.has(file),
);

describe('the light out of doors', () => {
  const lit = scenes.filter((file) => LIT.test(readFileSync(join(WORLD, file), 'utf8')));

  it('is found in the places we know', () => {
    expect(lit).toEqual(
      expect.arrayContaining([
        'StreetScene.tsx',
        'coast/CoastTown.tsx',
        'airport/AirportWorld.tsx',
      ]),
    );
  });

  it.each(lit)('%s goes by the season, not by the clock', (file) => {
    const source = readFileSync(join(WORLD, file), 'utf8');
    expect(source, WRITE).toMatch(TIMED);
    expect(source, WRITE).not.toMatch(/hours = minuteOfDay \/ 60/);
  });
});
