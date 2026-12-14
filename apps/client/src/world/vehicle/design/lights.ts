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
import type { BuiltVehicle } from './build.ts';
import { LAMP_GLOW } from './materials.ts';

export interface LampState {
  readonly lights: boolean;
  readonly brake: boolean;
  readonly indicator: 'none' | 'left' | 'right' | 'hazard';
  /** The indicator's blink phase: true while it is lit. */
  readonly blinkOn: boolean;
  readonly reverse: boolean;
}

function glow(
  car: BuiltVehicle,
  slot: 'head' | 'drl' | 'tail' | 'brake' | 'reverse',
  intensity: number,
): void {
  const material = car.materials[slot];
  if (material instanceof MeshStandardMaterial) material.emissiveIntensity = intensity;
}

export function setVehicleLamps(car: BuiltVehicle, state: LampState): void {
  const on = (slot: keyof typeof LAMP_GLOW, lit: boolean): number =>
    lit ? LAMP_GLOW[slot].on : LAMP_GLOW[slot].off;
  glow(car, 'head', on('head', state.lights));
  glow(car, 'drl', on('drl', state.lights));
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
