/**
 * The machines in a room, heard from where the raccoon stands: a fan, a
 * vending machine. Lane 29, 14 December.
 *
 * Any interior can hold these (Lane 7's kit, Lane 26's homes, the Mend's
 * vending machine), so this reads the room's own object list and needs no
 * wiring per place: an object whose kind is in `APPLIANCE_SOUND` hums, full
 * when close and gone past its reach. Where two objects share a loop, the
 * nearer one sets it. The fridge is not here: Flat 3B's room tone rides it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { APPLIANCE_SOUND, type InteriorObjectDef } from '@roomate/content';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { bedDriver, type BedDriver } from './bedDriver.ts';
import { falloff } from './placeTone.ts';
import type { SoundId } from './sounds.ts';

const INTERVAL = 0.25;

export interface ApplianceToneProps {
  readonly motion: MotionRef;
  readonly objects: readonly InteriorObjectDef[];
}

/** The loudest gain each appliance loop should have at a point. */
export function applianceGains(
  objects: readonly InteriorObjectDef[],
  x: number,
  z: number,
): ReadonlyMap<SoundId, number> {
  const gains = new Map<SoundId, number>();
  for (const object of objects) {
    const voice = APPLIANCE_SOUND[object.kind];
    if (voice === undefined) continue;
    const gain =
      falloff(Math.hypot(object.x - x, object.z - z), voice.near, voice.reach) * (voice.gain ?? 1);
    gains.set(voice.sound, Math.max(gains.get(voice.sound) ?? 0, gain));
  }
  return gains;
}

export function ApplianceTone({ motion, objects }: ApplianceToneProps): null {
  const since = useRef(INTERVAL);
  const beds = useMemo(() => {
    const drivers = new Map<SoundId, BedDriver>();
    for (const object of objects) {
      const voice = APPLIANCE_SOUND[object.kind];
      if (voice !== undefined && !drivers.has(voice.sound)) {
        drivers.set(voice.sound, bedDriver(voice.sound));
      }
    }
    return drivers;
  }, [objects]);

  useEffect(
    () => () => {
      for (const bed of beds.values()) bed.stop();
    },
    [beds],
  );

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < INTERVAL || beds.size === 0) return;
    since.current = 0;
    const gains = applianceGains(objects, motion.current.x, motion.current.z);
    for (const [sound, bed] of beds) bed.drive(gains.get(sound) ?? 0);
  });

  return null;
}
