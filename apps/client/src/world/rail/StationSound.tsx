/**
 * Riverside Central's sound (TRAIN.md §9, Lane 16's `station-concourse` and
 * `station-platform` zones): the ear is named into the hall or onto the
 * platform, and the station's own sources are placed in it.
 *
 * - **Trains:** a looping run sound that follows each train while it is on
 *   show, and the doors' slide at the moment they open and close, from the
 *   platform show itself so the sound and the picture agree.
 * - **The board:** a soft flap at the board whenever its rows change.
 * - **Gates and machines:** the paddles and the ticket printer, now and
 *   then, from their own places in the hall.
 *
 * Controls make no sound; these are all world events. Every sound id is one
 * Lane 16 already ships; a dedicated train set replaces them when it lands.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RIVERSIDE_CENTRAL, tailwayLine, type SoundZoneId } from '@roomate/content';
import { tailwayPlatformShow, type PlatformPhase } from '@roomate/sim';
import { playAt, registerEmitter, useSoundZone } from '../../audio/index.ts';
import { STOP_X, TRACKS } from './Platforms.tsx';

const Q = RIVERSIDE_CENTRAL.concourse;

interface StationSoundProps {
  /** Where the ear is: in the hall, or on the platform. */
  readonly zone: SoundZoneId;
  readonly minuteRef: { readonly current: number };
}

export function StationSound({ zone, minuteRef }: StationSoundProps): null {
  useSoundZone(zone);
  const phases = useRef<PlatformPhase[]>(TRACKS.map(() => 'empty'));
  const boardMinute = useRef(Math.floor(minuteRef.current));

  /* A run sound that rides with each train while it is in view. */
  useEffect(() => {
    const handles = TRACKS.map((track) => {
      const line = tailwayLine(track.line);
      return registerEmitter({
        sound: 'tramPass',
        cls: 'large',
        zone: 'station-platform',
        loop: true,
        at: () => {
          if (line === undefined) return null;
          const show = tailwayPlatformShow(line, 'central', track.direction, minuteRef.current);
          if (show.phase !== 'approach' && show.phase !== 'depart') return null;
          return { x: track.heading * (STOP_X + show.offsetMetres), y: 0.5, z: track.z };
        },
      });
    });
    /* The gate paddles and the ticket printer, now and then, where they stand. */
    const gates = registerEmitter({
      sound: 'latch',
      cls: 'small',
      zone: 'station-concourse',
      at: () => ({ x: 0, y: 0.9, z: Q.gateLineZ }),
      pulse: { first: 4, every: [6, 14] },
    });
    const printer = registerEmitter({
      sound: 'till',
      cls: 'small',
      zone: 'station-concourse',
      at: () => ({ x: -30.9, y: 0.7, z: -6.5 }),
      pulse: { first: 9, every: [18, 40] },
    });
    return () => {
      for (const handle of handles) handle.dispose();
      gates.dispose();
      printer.dispose();
    };
  }, [minuteRef]);

  /* Doors and the board's flap: one-shot events, at the moment they happen. */
  useFrame(() => {
    TRACKS.forEach((track, i) => {
      const line = tailwayLine(track.line);
      if (line === undefined) return;
      const phase = tailwayPlatformShow(line, 'central', track.direction, minuteRef.current).phase;
      const before = phases.current[i];
      phases.current[i] = phase;
      const at = { x: track.heading * STOP_X - track.heading * 20, y: 1.2, z: track.z };
      if (phase === 'opening' && before !== 'opening') playAt('slideOpen', at, { zone: 'station-platform' });
      if (phase === 'closing' && before !== 'closing') playAt('slideClose', at, { zone: 'station-platform' });
    });
    const minute = Math.floor(minuteRef.current);
    if (minute !== boardMinute.current) {
      boardMinute.current = minute;
      playAt('pageTurn', { x: 0, y: 5.6, z: -14 }, { cls: 'small', zone: 'station-concourse', gain: 0.6 });
    }
  });

  return null;
}
