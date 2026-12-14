/**
 * The quarter's two atmospheres: night and day.
 *
 * Night is a lighting model of its own, never the day scene darkened
 * (`docs/research/nightlife.md` §5): a very low blue-violet ambient, fog
 * of the same colour for depth and halos, and the light carried by the
 * place itself (washes, windows, signs, bulbs, lamp pools). Day is the same
 * street with the sun up, the signs off and the paint readable.
 *
 * Colours here are the renderer's look, not game tuning, so they live beside
 * the scene that uses them.
 */

import { Color, Vector3 } from 'three';

export type QuarterTime = 'night' | 'day';
export type QuarterTier = 'low' | 'mid' | 'high';

export interface QuarterMood {
  readonly time: QuarterTime;
  /** 0 by day, 1 at night: every shader blends on this. */
  readonly night: number;
  readonly background: Color;
  readonly skyTop: Color;
  readonly skyHorizon: Color;
  readonly fog: Color;
  /** Exponential-squared fog density. */
  readonly fogDensity: number;
  readonly sunDirection: Vector3;
  readonly sun: Color;
  readonly sunStrength: number;
  readonly hemiSky: Color;
  readonly hemiGround: Color;
  readonly hemiStrength: number;
  readonly exposure: number;
  /** How wet the road reads: 0 dry, 1 after rain. */
  readonly wetness: number;
}

export function quarterMood(time: QuarterTime): QuarterMood {
  if (time === 'night') {
    return {
      time,
      night: 1,
      background: new Color('#070816'),
      skyTop: new Color('#03040d'),
      skyHorizon: new Color('#1b1640'),
      fog: new Color('#0d0c22'),
      fogDensity: 0.0042,
      sunDirection: new Vector3(-0.3, 0.8, -0.4).normalize(),
      sun: new Color('#6f7fd6'),
      sunStrength: 0.08,
      hemiSky: new Color('#2a2f6a'),
      hemiGround: new Color('#140f1c'),
      hemiStrength: 0.22,
      exposure: 1.05,
      wetness: 0.85,
    };
  }
  return {
    time,
    night: 0,
    background: new Color('#a9c4dc'),
    skyTop: new Color('#5f8fc4'),
    skyHorizon: new Color('#d8e4ec'),
    fog: new Color('#c3d2de'),
    fogDensity: 0.0026,
    sunDirection: new Vector3(0.55, 0.72, 0.42).normalize(),
    sun: new Color('#fff1dc'),
    sunStrength: 1.7,
    hemiSky: new Color('#b9d2ea'),
    hemiGround: new Color('#6b6258'),
    hemiStrength: 0.75,
    exposure: 1,
    wetness: 0.15,
  };
}
