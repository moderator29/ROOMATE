/**
 * The engine of the vehicle the player drives (Lane 29's engine sets, on
 * Lane 16's engine).
 *
 * Two looping emitters ride the car's own position: the idle, full at a
 * standstill, and the drive loop, rising and pitching up with speed. Setting
 * off from a stop plays the pull-away where the car is. Getting in is the
 * door and then the starter; getting out is the engine dying and the door. The numbers are
 * `ENGINE_SETS` and `ENGINE_OF_KIND` in content; the speed is the one the
 * drive already publishes (`perfStats.driveSpeedMps`), read ten times a
 * second, so the car does no extra per-frame work.
 */

import { useEffect } from 'react';
import { ENGINE_OF_KIND, ENGINE_SETS, vehicleKind, type VehicleKindId } from '@roomate/content';
import { topSpeedOf } from '@roomate/sim';
import { perfStats } from '../perf/stats.ts';
import { playAt, playCentred, registerEmitter } from './engine/engine.ts';

const EVERY_MS = 100;

/** Below this a car is standing; the pull-away needs it to have stopped first. */
const STANDING_MPS = 0.3;

/** The two loops' gains and the drive loop's rate at a share of top speed. */
export function engineMix(
  share: number,
  rate: readonly [number, number],
): { readonly idle: number; readonly drive: number; readonly rate: number } {
  const k = Math.min(1, Math.max(0, share));
  return {
    idle: Math.max(0, 1 - k * 3),
    drive: Math.min(1, k * 3),
    rate: rate[0] + (rate[1] - rate[0]) * k,
  };
}

export interface EngineToneProps {
  readonly kindId: VehicleKindId;
  /** The driven vehicle's pose, written every frame by the drive. */
  readonly drivenRef: { readonly current: { readonly x: number; readonly z: number } | null };
}

export function EngineTone({ kindId, drivenRef }: EngineToneProps): null {
  useEffect(() => {
    const setId = ENGINE_OF_KIND[kindId];
    if (setId === null) return;
    const set = ENGINE_SETS[setId];
    const top = Math.max(topSpeedOf(vehicleKind(kindId)), 0.001);
    const at = (): { x: number; y: number; z: number } | null => {
      const pose = drivenRef.current;
      return pose === null ? null : { x: pose.x, y: 0.6, z: pose.z };
    };
    const idle = registerEmitter({ sound: set.idle, at, cls: 'large', loop: true });
    const drive = registerEmitter({ sound: set.drive, at, cls: 'large', loop: true, gain: 0 });
    if (set.door !== undefined) playCentred(set.door);
    if (set.start !== undefined) playCentred(set.start, 0.6);
    let standing = true;
    const tick = (): void => {
      const speed = Math.abs(perfStats.driveSpeedMps);
      const mix = engineMix(speed / top, set.rate);
      idle.setGain(mix.idle);
      drive.setGain(mix.drive);
      drive.setRate(mix.rate);
      if (standing && speed > set.setOff) {
        const where = at();
        if (where !== null) playAt(set.pullAway, where, { cls: 'large' });
        standing = false;
      } else if (speed < STANDING_MPS) {
        standing = true;
      }
    };
    tick();
    const timer = window.setInterval(tick, EVERY_MS);
    return () => {
      window.clearInterval(timer);
      idle.dispose();
      drive.dispose();
      if (set.stop !== undefined) playCentred(set.stop);
      if (set.door !== undefined) playCentred(set.door, 0.5);
    };
  }, [kindId, drivenRef]);

  return null;
}
