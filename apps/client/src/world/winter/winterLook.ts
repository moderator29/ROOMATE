/**
 * The hour's own grade, turned cold for winter (`WINTER.grade`). Pure, so
 * the street's look and its test read the same answer.
 */

import { Color } from 'three';
import { WINTER, type Grade } from '@roomate/content';

export function winterGrade(grade: Grade): Grade {
  const lift = WINTER.grade.lift;
  return {
    ...grade,
    lift: [grade.lift[0] + lift[0], grade.lift[1] + lift[1], grade.lift[2] + lift[2]],
    gamma: grade.gamma * WINTER.grade.gamma,
    saturation: grade.saturation + WINTER.grade.saturation,
    temperature: grade.temperature + WINTER.grade.temperature,
  };
}

/** How far into the dusk and into the night an hour is, each 0 to 1. */
export function winterSkyWeights(hour: number): { readonly dusk: number; readonly night: number } {
  const sky = WINTER.sky;
  const h = ((hour % 24) + 24) % 24;
  const ramp = (from: number, to: number): number =>
    Math.min(1, Math.max(0, (h - from) / (to - from)));
  if (h < 12) {
    /* The morning: night, then a short blue dawn, then day. */
    const lift = ramp(sky.dawnFrom, sky.dayFrom);
    return { dusk: lift < 0.5 ? lift * 2 : (1 - lift) * 2, night: Math.max(0, 1 - lift * 2) };
  }
  const dusk = ramp(sky.duskFrom, sky.duskAt);
  const night = ramp(sky.duskAt, sky.nightFrom);
  return { dusk: dusk * (1 - night), night };
}

export interface WinterSkyColours {
  readonly zenith: Color;
  readonly mid: Color;
  readonly glow: Color;
  /** How strongly the low warm glow shows, 0 to 1: only at dusk and dawn. */
  readonly glowStrength: number;
}

/** The winter sky's colours at an hour: day, dusk and night blended by `winterSkyWeights`. */
export function winterSkyAt(hour: number): WinterSkyColours {
  const { dusk, night } = winterSkyWeights(hour);
  const blend = (key: 'zenith' | 'mid' | 'glow'): Color => {
    const day = new Color(WINTER.sky.day[key]);
    const out = day.lerp(new Color(WINTER.sky.dusk[key]), Math.min(1, dusk + night));
    return out.lerp(new Color(WINTER.sky.night[key]), night);
  };
  return { zenith: blend('zenith'), mid: blend('mid'), glow: blend('glow'), glowStrength: dusk };
}
