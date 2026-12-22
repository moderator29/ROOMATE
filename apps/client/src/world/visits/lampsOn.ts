/**
 * The lamps of a friend's home come on with the evening outside
 * (`lightHour`): `eveningHome` in content says which of them, and how bright.
 */

import {
  eveningHome,
  hostOf,
  viewPhase,
  type HomeLightLook,
  type InteriorDef,
} from '@roomate/content';
import { lightHour } from '../winter/light.ts';

const LOOKS = new Map<InteriorDef, HomeLightLook>();

/** The light to hand the scene, or nothing by day and anywhere that is not a friend's home. */
export function lampsOn(
  place: string,
  interior: InteriorDef,
  clockHour: number,
): { readonly homeLight?: HomeLightLook } {
  if (hostOf(place) === null) return {};
  const phase = viewPhase(lightHour(clockHour));
  if (phase === 'day' || phase === 'golden') return {};
  const look = LOOKS.get(interior) ?? eveningHome(interior.objects);
  LOOKS.set(interior, look);
  return { homeLight: look };
}
