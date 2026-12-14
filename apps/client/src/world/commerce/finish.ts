/**
 * A front's frame material, from the brand's `signage.finish`.
 *
 * The 14 December architecture references read as premium because each unit
 * is framed in its own material; this is the one table that turns the
 * bible's word for it into a colour and a surface, so a timber front and a
 * brass one never come out the same grey.
 */

import type { Brand, FrontFinish } from '@roomate/content';

export interface FinishLook {
  readonly colour: string;
  readonly roughness: number;
  readonly metalness: number;
}

const FINISHES: Readonly<Record<Exclude<FrontFinish, 'painted'>, FinishLook>> = {
  timber: { colour: '#8a5a35', roughness: 0.7, metalness: 0 },
  brass: { colour: '#b08d57', roughness: 0.35, metalness: 0.75 },
  'black-steel': { colour: '#1d1f22', roughness: 0.45, metalness: 0.6 },
  'white-stone': { colour: '#e9e5dc', roughness: 0.8, metalness: 0 },
  'dark-stone': { colour: '#3b3a3c', roughness: 0.65, metalness: 0 },
  brick: { colour: '#9a4f3a', roughness: 0.9, metalness: 0 },
  tile: { colour: '#d7dde0', roughness: 0.35, metalness: 0 },
  glass: { colour: '#9fb3bd', roughness: 0.2, metalness: 0.4 },
};

export function finishOf(brand: Brand): FinishLook {
  const finish = brand.signage.finish;
  if (finish === 'painted') return { colour: brand.palette.primary, roughness: 0.55, metalness: 0 };
  return FINISHES[finish];
}

/** Whether a brand's sign gives light of its own after dark. */
export function signGlows(brand: Brand): boolean {
  return brand.signage.light !== 'unlit';
}

/** Facing in degrees about Y to the radians three wants. */
export function yaw(facing: number): number {
  return (facing * Math.PI) / 180;
}

/** The hour as night or day for a sign: the lamps' own window, near enough. */
export function isNight(hour: number): boolean {
  return hour >= 18.5 || hour < 6.5;
}
