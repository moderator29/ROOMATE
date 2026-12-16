/**
 * The train ride on its own, for the films and for checking it:
 * `/rail.html?view=ride`. A developer tool like the rest of the harness.
 *
 * `?at=` seconds into the ride to start from; `?freeze=1` holds there for a
 * still; `?shot=` holds one framing (`TRAIN_RIDE_SHOTS`); `?to=` and
 * `?from=` name the stations; `?who=` the raccoon; `?hour=` the light
 * (13, a sunny midday, by default); `?cruise=` the seconds between
 * stations; `?hud=off` hides the chip.
 */

import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ACESFilmicToneMapping, Color } from 'three';
import {
  CHARACTERS,
  TRAIN_RIDE,
  TRAIN_RIDE_SHOTS,
  type CharacterId,
  type TrainRideShot,
  type TrainRideShotId,
} from '@roomate/content';
import { trainRideAt, trainRideSeconds, type TrainRidePhase } from '@roomate/sim';
import { exposeStatsForDebug } from '../../../perf/stats.ts';
import { TrainRideHud } from './TrainRideHud.tsx';
import { TrainRideScene } from './TrainRideScene.tsx';
import '../../transit/harness.css';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function number(name: string, fallback: number): number {
  const value = Number(query(name) ?? '');
  return query(name) !== null && Number.isFinite(value) ? value : fallback;
}

function isShot(value: string | null): value is TrainRideShotId {
  return value !== null && value in TRAIN_RIDE_SHOTS;
}

function isCharacter(value: string | null): value is CharacterId {
  return CHARACTERS.some((c) => c.id === value);
}

/** `?eye=x,y,z,ax,ay,az`: a lens placed by hand, outside the car (or aboard with `inside=1`). */
function eyeAsked(): TrainRideShot | null {
  const n = (query('eye') ?? '').split(',').map(Number);
  if (n.length !== 6 || n.some((v) => !Number.isFinite(v))) return null;
  const [x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0] = n;
  return { eye: [x, y, z], at: [ax, ay, az], fov: 55, inside: query('inside') === '1' };
}

function Clock({
  secondsRef,
  frozen,
  end,
  onPhase,
  cruise,
}: {
  readonly secondsRef: { current: number };
  readonly frozen: boolean;
  readonly end: number;
  readonly onPhase: (phase: TrainRidePhase) => void;
  readonly cruise: number;
}): null {
  const last = useRef<TrainRidePhase | null>(null);
  useFrame((_, delta) => {
    if (!frozen) secondsRef.current = Math.min(end, secondsRef.current + Math.min(delta, 0.25));
    const phase = trainRideAt(secondsRef.current, cruise).phase;
    if (phase !== last.current) {
      last.current = phase;
      onPhase(phase);
    }
  });
  return null;
}

export function RideHarness(): React.JSX.Element {
  useEffect(exposeStatsForDebug, []);
  const cruise = number('cruise', TRAIN_RIDE.cruiseSeconds);
  const secondsRef = useRef(number('at', 0));
  const frozen = query('freeze') === '1';
  const shotAsked = query('shot');
  const whoAsked = query('who');
  const who: CharacterId = isCharacter(whoAsked) ? whoAsked : 'boss';
  const toName = query('to') ?? 'Kestrel Rise';
  const fromName = query('from') ?? 'Riverside Central';
  const [phase, setPhase] = useState<TrainRidePhase>('waiting');
  return (
    <div className="harness" data-testid="ride-harness" data-phase={phase}>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ near: 0.05, far: 1800 }}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.9 }}
        scene={{ background: new Color('#bcd4e6') }}
      >
        <Clock
          secondsRef={secondsRef}
          frozen={frozen}
          end={trainRideSeconds(cruise)}
          onPhase={setPhase}
          cruise={cruise}
        />
        <TrainRideScene
          secondsRef={secondsRef}
          cruiseSeconds={cruise}
          fromName={fromName}
          toName={toName}
          characterId={who}
          hour={number('hour', 13)}
          shot={isShot(shotAsked) ? shotAsked : eyeAsked()}
        />
      </Canvas>
      {query('hud') === 'off' ? null : (
        <TrainRideHud label="Moss Line" toName={toName} phase={phase} />
      )}
    </div>
  );
}
