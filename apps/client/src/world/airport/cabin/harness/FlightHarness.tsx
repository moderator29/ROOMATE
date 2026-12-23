/**
 * The flight on its own, for the films and for checking it:
 * `/cabin.html?view=ride`. A developer tool like the rest of the harness.
 *
 * `?at=` seconds into the ride to start from (or `?beat=` a named beat,
 * such as `clicked`, `liftOff` or `touchdown`, with `?after=` seconds on
 * from it); `?freeze=1` holds there for a still; `?shot=` holds one framing
 * (`FLIGHT_RIDE_SHOTS`); `?seat=` the seat as on a pass (`4A` by default);
 * `?who=` the raccoon; `?hud=off` hides the chip; `?eye=x,y,z,ax,ay,az` a
 * lens placed by hand in the cabin's frame (`?fov=` its field, 50 by default).
 */

import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping, Color } from 'three';
import {
  CHARACTERS,
  FLIGHT_RIDE_LENS,
  FLIGHT_RIDE_SHOTS,
  type CharacterId,
  type FlightRideShotId,
} from '@roomate/content';
import {
  flightRideAt,
  flightRideBeats,
  flightRideSeconds,
  parseSeat,
  SEAT_LETTERS,
  type FlightRideBeats,
  type FlightRidePhase,
} from '@roomate/sim';
import { exposeStatsForDebug } from '../../../../perf/stats.ts';
import { flightLine } from '../play/CabinRideHud.tsx';
import { FlightRideScene } from '../play/FlightRideScene.tsx';
import type { FlightLens } from '../play/flightDirector.ts';
import '../../../transit/harness.css';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function number(name: string, fallback: number): number {
  const value = Number(query(name) ?? '');
  return query(name) !== null && Number.isFinite(value) ? value : fallback;
}

function isShot(value: string | null): value is FlightRideShotId {
  return FLIGHT_RIDE_SHOTS.some((s) => s === value);
}

function isCharacter(value: string | null): value is CharacterId {
  return CHARACTERS.some((c) => c.id === value);
}

function isBeat(beats: FlightRideBeats, value: string | null): value is keyof FlightRideBeats {
  return value !== null && value in beats;
}

/** `?eye=x,y,z,ax,ay,az`: a lens placed by hand, as on the train's harness. */
function eyeAsked(): FlightLens | null {
  const n = (query('eye') ?? '').split(',').map(Number);
  if (n.length !== 6 || n.some((v) => !Number.isFinite(v))) return null;
  const [x, y, z, ax, ay, az] = n as [number, number, number, number, number, number];
  return { eye: [x, y, z], at: [ax, ay, az], fov: number('fov', 50) };
}

/** The seat from `?seat=`, as printed on a pass. */
function seatAsked(): { readonly row: number; readonly seat: number } {
  const parsed = parseSeat(query('seat') ?? '4A');
  if (parsed === null) return { row: 3, seat: 0 };
  return { row: parsed.row - 1, seat: Math.max(0, SEAT_LETTERS.indexOf(parsed.letter)) };
}

function Clock({
  secondsRef,
  frozen,
  end,
  onPhase,
  seat,
}: {
  readonly secondsRef: { current: number };
  readonly frozen: boolean;
  readonly end: number;
  readonly onPhase: (phase: FlightRidePhase) => void;
  readonly seat: { readonly row: number; readonly seat: number };
}): null {
  const last = useRef<FlightRidePhase | null>(null);
  useFrame((_, delta) => {
    if (!frozen) secondsRef.current = Math.min(end, secondsRef.current + Math.min(delta, 0.25));
    const phase = flightRideAt(secondsRef.current, seat.row, seat.seat).phase;
    if (phase !== last.current) {
      last.current = phase;
      onPhase(phase);
    }
  });
  return null;
}

export function FlightHarness(): React.JSX.Element {
  useEffect(exposeStatsForDebug, []);
  const [seat] = useState(seatAsked);
  const beats = flightRideBeats(seat.row, seat.seat);
  const beat = query('beat');
  const start = isBeat(beats, beat) ? beats[beat] + number('after', 0) : number('at', 0);
  const secondsRef = useRef(start);
  const shotAsked = query('shot');
  const whoAsked = query('who');
  const who: CharacterId = isCharacter(whoAsked) ? whoAsked : 'boss';
  const [phase, setPhase] = useState<FlightRidePhase>('boarding');
  return (
    <div className="harness" data-testid="flight-harness" data-phase={phase}>
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.1 }}
        camera={{ fov: FLIGHT_RIDE_LENS.aisle.fov, near: 0.05, far: 80 }}
        scene={{ background: new Color('#cdd9df') }}
      >
        <Clock
          secondsRef={secondsRef}
          frozen={query('freeze') === '1'}
          end={flightRideSeconds(seat.row, seat.seat)}
          onPhase={setPhase}
          seat={seat}
        />
        <FlightRideScene
          secondsRef={secondsRef}
          seat={seat}
          characterId={who}
          shot={isShot(shotAsked) ? shotAsked : null}
          eye={eyeAsked()}
          sound={false}
        />
      </Canvas>
      {query('hud') === 'off' ? null : (
        <div className="harness__panel" data-testid="flight-chip">
          {flightLine(phase)}
        </div>
      )}
    </div>
  );
}
