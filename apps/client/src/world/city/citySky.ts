/**
 * The sky over the street at an hour (`CITY_SKY_KEYS`), under the same sun
 * that lights it (`outdoorSun`), clear or with a lid of cloud. Pure.
 */

import { Color, Vector3 } from 'three';
import { CITY_SKY_KEYS, CITY_SKY_VEIL } from '@roomate/content';
import { between, outdoorSun } from '../../scene/lighting/outdoorSun.ts';
import type { DomeSky } from '../sea/skyGlsl.ts';
import { coldFog } from '../winter/winterLook.ts';

const VEIL = new Color(CITY_SKY_VEIL.colour);

export function citySkyAt(hours: number, clear: boolean): DomeSky {
  const { from, to, t: raw } = between(CITY_SKY_KEYS, hours);
  const t = raw * raw * (3 - 2 * raw);
  const mix = (key: 'zenith' | 'horizon' | 'glow' | 'cloudLit' | 'cloudShade'): Color =>
    new Color(from[key]).lerp(new Color(to[key]), t);
  const night = from.night + (to.night - from.night) * t;
  const cover = from.cloudCover + (to.cloudCover - from.cloudCover) * t;
  const light = outdoorSun(hours);
  const [x, y, z] = light.toLight;
  const sky = {
    sunDirection: light.sun,
    sunElevation: light.sunElevation,
    /* By night the light in the street is the moon's. */
    moonDirection: new Vector3(x, y, z),
    moonUp: night,
    sunColour: light.sunElevation > 0 ? light.colour : mix('glow'),
    zenith: mix('zenith'),
    horizon: mix('horizon'),
    glow: mix('glow'),
    cloudLit: mix('cloudLit'),
    cloudShade: mix('cloudShade'),
    cloudCover: cover,
    haze: 1,
    night,
  };
  if (clear) return sky;
  const grey = (own: Color, by: number): Color => coldFog(own, VEIL, by, new Color());
  return {
    ...sky,
    moonUp: night * CITY_SKY_VEIL.stars,
    night: night * CITY_SKY_VEIL.stars,
    sunColour: sky.sunColour.multiplyScalar(CITY_SKY_VEIL.sun),
    zenith: grey(sky.zenith, CITY_SKY_VEIL.zenith).lerp(sky.horizon, 0.3),
    horizon: grey(sky.horizon, CITY_SKY_VEIL.horizon),
    glow: grey(sky.glow, CITY_SKY_VEIL.horizon),
    cloudLit: grey(sky.cloudLit, CITY_SKY_VEIL.zenith),
    cloudShade: grey(sky.cloudShade, CITY_SKY_VEIL.zenith),
    cloudCover: CITY_SKY_VEIL.cloudCover,
  };
}
