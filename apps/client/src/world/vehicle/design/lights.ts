/**
 * Switching a designed vehicle's lamps.
 *
 * Each car has its own lamp materials, so one call lights one car: head
 * lamps, the tail lamps that come on with them, the brake lamps, either
 * indicator (blinking is the caller's clock: pass `blinkOn`), and the
 * reversing lamps. Far away a car has a single tail shape, which brakes by
 * glowing harder.
 */

import { MeshStandardMaterial } from 'three';
import { LAMP_GLOW, type Detail, type VehicleMaterials } from './materials.ts';

/** Anything with lamp materials: a built car, or a model dressed by `dressVehicle`. */
export interface LampTarget {
  readonly materials: VehicleMaterials;
  readonly detail: Detail;
}

export interface LampState {
  readonly lights: boolean;
  readonly brake: boolean;
  readonly indicator: 'none' | 'left' | 'right' | 'hazard';
  /** The indicator's blink phase: true while it is lit. */
  readonly blinkOn: boolean;
  readonly reverse: boolean;
}

function glow(
  car: LampTarget,
  slot: 'head' | 'drl' | 'tail' | 'brake' | 'reverse' | 'badgeLit',
  intensity: number,
): void {
  const material = car.materials[slot];
  if (material instanceof MeshStandardMaterial) material.emissiveIntensity = intensity;
}

export function setVehicleLamps(car: LampTarget, state: LampState): void {
  const on = (slot: keyof typeof LAMP_GLOW, lit: boolean): number =>
    lit ? LAMP_GLOW[slot].on : LAMP_GLOW[slot].off;
  glow(car, 'head', on('head', state.lights));
  glow(car, 'drl', on('drl', state.lights));
  // A lit badge glows with the running lights.
  glow(car, 'badgeLit', on('drl', state.lights) * 0.6);
  const tail = on('tail', state.lights);
  glow(car, 'tail', car.detail === 'far' && state.brake ? LAMP_GLOW.brake.on : tail);
  glow(car, 'brake', on('brake', state.brake));
  glow(car, 'reverse', on('reverse', state.reverse));
  const left = state.indicator === 'left' || state.indicator === 'hazard';
  const right = state.indicator === 'right' || state.indicator === 'hazard';
  const indicator = (lit: boolean): number => on('indicator', lit && state.blinkOn);
  const material = (slot: 'indicatorLeft' | 'indicatorRight', lit: boolean): void => {
    const m = car.materials[slot];
    if (m instanceof MeshStandardMaterial) m.emissiveIntensity = indicator(lit);
  };
  material('indicatorLeft', left);
  material('indicatorRight', right);
}
