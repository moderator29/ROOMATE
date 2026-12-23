/**
 * The look of a frame at one hour in one district, blended from the tables
 * in `packages/content/src/render/look.ts`. Pure: no three.js objects, so it
 * is tested on its own and every scene reads the same answer.
 */

import {
  DISTRICT_LOOKS,
  HOUR_LOOKS,
  type Grade,
  type HdriId,
  type HourLook,
  type LookDistrict,
  type SkyBand,
} from '@roomate/content';

export interface Look {
  readonly band: SkyBand;
  readonly hdri: HdriId;
  /** How hard the sky's image lights and reflects (`scene.environmentIntensity`). */
  readonly environment: number;
  /** The fog's colour as #rrggbb, and its density per metre at street level; 0 is none. */
  readonly fog: string;
  readonly fogDensity: number;
  readonly grade: Grade;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function lerp3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): readonly [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function mixHex(a: string, b: string, t: number): string {
  const channel = (hex: string, at: number): number => parseInt(hex.slice(at, at + 2), 16);
  const out = [1, 3, 5].map((at) =>
    Math.round(lerp(channel(a, at), channel(b, at), t))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`;
}

/** Between two grades. */
export function mixGrade(a: Grade, b: Grade, t: number): Grade {
  return {
    lift: lerp3(a.lift, b.lift, t),
    gain: lerp3(a.gain, b.gain, t),
    gamma: lerp(a.gamma, b.gamma, t),
    contrast: lerp(a.contrast, b.contrast, t),
    saturation: lerp(a.saturation, b.saturation, t),
    temperature: lerp(a.temperature, b.temperature, t),
  };
}

/** The two hour keys either side of an hour, and how far between them it is. */
function around(hour: number): {
  readonly from: HourLook;
  readonly to: HourLook;
  readonly t: number;
} {
  const keys = HOUR_LOOKS;
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (first === undefined || last === undefined) throw new Error('HOUR_LOOKS has no keys');
  const h = ((hour % 24) + 24) % 24;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const from = keys[i];
    const to = keys[i + 1];
    if (from !== undefined && to !== undefined && h >= from.hour && h <= to.hour) {
      return { from, to, t: (h - from.hour) / (to.hour - from.hour) };
    }
  }
  const span = 24 - last.hour + first.hour;
  return { from: last, to: first, t: (h - last.hour) / span };
}

/** The look at an hour of the day (0 to 24, fractions allowed) in a district. */
export function lookAt(district: LookDistrict, hour: number): Look {
  const { from, to, t } = around(hour);
  const place = DISTRICT_LOOKS[district];
  const band = t < 0.5 ? from.band : to.band;
  const base = mixGrade(from.grade, to.grade, t);
  return {
    band,
    hdri: place.skies[band],
    environment: lerp(from.environment, to.environment, t) * place.environmentScale,
    fog: mixHex(from.fog, to.fog, t),
    fogDensity: lerp(from.fogDensity, to.fogDensity, t) * place.fogScale,
    grade: {
      ...base,
      temperature: base.temperature + place.lean.temperature,
      saturation: base.saturation + place.lean.saturation,
      contrast: base.contrast + place.lean.contrast,
    },
  };
}
