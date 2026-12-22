/**
 * How he is, in one plain sentence and one face: "Fed, worn out, mostly
 * sane." The three figures say the same thing underneath, for whoever wants
 * them. Read from the same lines the HUD's own warnings are drawn at.
 */

import { j, type HudMeterKey } from '@roomate/content';
import type { MoodFace } from '../../ui/index.ts';

type Meters = Readonly<Record<HudMeterKey, number>>;
type Standing = 'good' | 'fair' | 'poor';

const GOOD_FROM = 60;
const FAIR_FROM = 25;

function standing(value: number): Standing {
  if (value >= GOOD_FROM) return 'good';
  return value > FAIR_FROM ? 'fair' : 'poor';
}

/** Food first, because it is what he would tell you first. */
export function howHeIs(meters: Meters): string {
  return j('journey.how', {
    hunger: j(`journey.how.hunger.${standing(meters.hunger)}`),
    health: j(`journey.how.health.${standing(meters.health)}`),
    sanity: j(`journey.how.sanity.${standing(meters.sanity)}`),
  });
}

/** The face that goes with it: his worst trouble's, or his own on a plain day. */
export function faceOf(meters: Meters): MoodFace | undefined {
  const worst = Math.min(meters.hunger, meters.health, meters.sanity);
  if (worst >= GOOD_FROM) return 'happy';
  if (worst > FAIR_FROM) return undefined;
  if (worst === meters.hunger) return 'hungry';
  return worst === meters.health ? 'sad' : 'frustrated';
}
