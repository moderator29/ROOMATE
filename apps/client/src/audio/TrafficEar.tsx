/**
 * The road's engines: the nearest few vehicles, each heard where it is.
 *
 * The traffic draws every vehicle; only the nearest `VEHICLE_HEARING.voices`
 * get an engine, placed at the vehicle, its rate and level following its
 * speed and throttle (`engineVoice`). The rest of the road is the street
 * bed. The player's own car is on the same list, so driving is heard from
 * the seat. Ten times a second, one loop over the fleet already drawn.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { VEHICLE_HEARING, VEHICLE_SOUND, type VehicleKindId } from '@roomate/content';
import { listenerAt, registerEmitter, type EmitterHandle } from './engine/engine.ts';
import { engineVoice } from './engine/rules.ts';

/** What the ear needs of a vehicle; the fleet's drawn entries carry it. */
export interface HeardVehicle {
  readonly x: number;
  readonly z: number;
  readonly kindId: VehicleKindId;
  readonly sound?: {
    readonly id: number;
    readonly speedMps: number;
    /** 0 to 1, when known: the player's car knows it, the traffic does not. */
    readonly throttle?: number;
  };
}

interface Voice {
  readonly handle: EmitterHandle;
  readonly kindId: VehicleKindId;
  readonly at: { x: number; y: number; z: number };
}

const EVERY = 0.1;

export function TrafficEar({
  fleetRef,
}: {
  readonly fleetRef: { readonly current: readonly HeardVehicle[] };
}): null {
  const voices = useRef(new Map<number, Voice>());
  const since = useRef(EVERY);

  useEffect(() => {
    const held = voices.current;
    return () => {
      for (const voice of held.values()) voice.handle.dispose();
      held.clear();
    };
  }, []);

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < EVERY) return;
    since.current = 0;
    const ear = listenerAt();
    const reach = VEHICLE_HEARING.radius * VEHICLE_HEARING.radius;
    const near: { readonly vehicle: HeardVehicle; readonly d: number }[] = [];
    for (const vehicle of fleetRef.current) {
      if (vehicle.sound === undefined) continue;
      const d = (vehicle.x - ear.x) ** 2 + (vehicle.z - ear.z) ** 2;
      if (d <= reach) near.push({ vehicle, d });
    }
    near.sort((a, b) => a.d - b.d);
    const keep = new Set<number>();
    for (const { vehicle } of near.slice(0, VEHICLE_HEARING.voices)) {
      const state = vehicle.sound;
      if (state === undefined) continue;
      keep.add(state.id);
      let voice = voices.current.get(state.id);
      if (voice !== undefined && voice.kindId !== vehicle.kindId) {
        voice.handle.dispose();
        voice = undefined;
      }
      if (voice === undefined) {
        const at = { x: vehicle.x, y: 0.6, z: vehicle.z };
        voice = {
          kindId: vehicle.kindId,
          at,
          handle: registerEmitter({
            sound: VEHICLE_SOUND[vehicle.kindId].sound,
            at: () => at,
            cls: 'large',
            loop: true,
          }),
        };
        voices.current.set(state.id, voice);
      }
      voice.at.x = vehicle.x;
      voice.at.z = vehicle.z;
      const engine = VEHICLE_SOUND[vehicle.kindId];
      const moving = Math.abs(state.speedMps) > VEHICLE_HEARING.stillMps;
      const sound = engineVoice(engine, state.speedMps, state.throttle ?? (moving ? 0.2 : 0));
      voice.handle.setRate(sound.rate);
      voice.handle.setGain(sound.gain);
    }
    for (const [id, voice] of voices.current) {
      if (keep.has(id)) continue;
      voice.handle.dispose();
      voices.current.delete(id);
    }
  });

  return null;
}
