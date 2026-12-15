/** Moving slots with the thing that carries them: turn about the origin, then move. */

import type { LightSlot, PlanterSlot } from '@roomate/content';

export function placeLights(
  slots: readonly LightSlot[],
  dx: number,
  dy: number,
  dz: number,
  rotY = 0,
): LightSlot[] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return slots.map((slot) => ({
    ...slot,
    x: dx + slot.x * cos + slot.z * sin,
    y: dy + slot.y,
    z: dz - slot.x * sin + slot.z * cos,
    floor: dy + slot.floor,
  }));
}

export function placePlanters(
  slots: readonly PlanterSlot[],
  dx: number,
  dy: number,
  dz: number,
  rotY = 0,
): PlanterSlot[] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return slots.map((slot) => ({
    ...slot,
    x: dx + slot.x * cos + slot.z * sin,
    y: dy + slot.y,
    z: dz - slot.x * sin + slot.z * cos,
    rotY: slot.rotY + rotY,
  }));
}
