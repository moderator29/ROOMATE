/**
 * What a running device does each frame, as plain numbers.
 *
 * Pure, so the animator and the sound mix share one answer and a test can
 * hold it: a fan at 3 spins faster than at 1, eases there rather than
 * snapping, and a fan nobody can hear is silent.
 */

import { DEVICE_FEEL, type DeviceKind } from '@roomate/content';

/** The blade speed a fan is heading for at this setting, radians a second. */
export function targetSpin(kind: DeviceKind, setting: number): number {
  if (kind !== 'ceiling-fan' && kind !== 'standing-fan') return 0;
  return DEVICE_FEEL.bladeRadPerSec[setting] ?? 0;
}

/** One frame of easing from the speed the blades have to the one they want. */
export function easeTowards(current: number, target: number, rate: number, dt: number): number {
  const share = 1 - Math.exp(-rate * dt);
  const next = current + (target - current) * share;
  return Math.abs(target - next) < 0.001 ? target : next;
}

/** How loud a device is where the player stands, 0 to 1. */
export function heardGain(kind: DeviceKind, setting: number, metres: number): number {
  if (setting === 0) return 0;
  const falloff = Math.max(0, 1 - metres / DEVICE_FEEL.hearMetres);
  if (falloff === 0) return 0;
  const at =
    kind === 'ac-split'
      ? DEVICE_FEEL.acGain
      : kind === 'tv'
        ? 0
        : (DEVICE_FEEL.fanGain[setting] ?? 0);
  return at * falloff * falloff;
}

/** A standing fan's sweep angle at a time, radians either side of ahead. */
export function sweepAngle(seconds: number): number {
  return Math.sin((seconds / DEVICE_FEEL.sweepSeconds) * Math.PI * 2) * DEVICE_FEEL.sweepRad;
}
