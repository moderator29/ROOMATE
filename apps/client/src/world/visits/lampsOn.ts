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

/**
 * The hour and the light to hand the scene, or nothing anywhere that is not a
 * friend's home. Without the hour the room was lit for the day whatever the
 * clock said, with a daylight garden in the window at eight in the evening.
 */
export function lampsOn(
  place: string,
  interior: InteriorDef,
  clockHour: number,
): { readonly hours?: number; readonly homeLight?: HomeLightLook } {
  if (hostOf(place) === null) return {};
  const phase = viewPhase(lightHour(clockHour));
  if (phase === 'day' || phase === 'golden') return { hours: clockHour };
  const look = LOOKS.get(interior) ?? eveningHome(interior.objects);
  LOOKS.set(interior, look);
  return { hours: clockHour, homeLight: look };
}
