/**
 * Who rides car 2 with him (`TRAIN_PASSENGERS`): two having a row by the
 * far door, two talking quietly across the aisle, one sipping a can, one on
 * the phone, one asleep. Each plays their clips in turn for the whole ride,
 * turns to the one they are talking to, and says their lines
 * (`TRAIN_LINES`) in the game's own speech bubbles.
 *
 * A seated rider is put on his place as he is on a chair at home, his legs
 * his own length and his feet on the floor (`railSeat.ts`).
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  TRAIN_LINES,
  TRAIN_LINES_LOOP,
  TRAIN_PASSENGERS,
  trainSeatAt,
  RIDER_LOD_BANDS,
  type CharacterClip,
  type TrainLine,
  type TrainPassenger,
} from '@roomate/content';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';
import { LOOK_HEIGHT_M } from '../../../scene/motion.ts';
import { OverHead } from '../../../scene/OverHead.tsx';
import { SpeechBubble } from '../../../ui/SpeechBubble.tsx';
import { railSeatFrame } from './railSeat.ts';

/** Seated eyes sit this much lower than standing ones. */
const SEATED_DROP_M = 0.42;

interface Placed {
  readonly passenger: TrainPassenger;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly seated: boolean;
}

function place(p: TrainPassenger): Placed {
  if (p.place.kind === 'stand') {
    return { passenger: p, x: p.place.x, z: p.place.z, facing: p.place.facing, seated: false };
  }
  const [x, z] = trainSeatAt(p.place.x, p.place.side);
  /* Platform-side seats face across to the far side (+z), far-side seats the other way. */
  return { passenger: p, x, z, facing: p.place.side === 'platform' ? 0 : Math.PI, seated: true };
}

/** The clip a passenger is playing `seconds` into the ride. */
export function clipAt(p: TrainPassenger, seconds: number): CharacterClip | null {
  const loop = p.clips.reduce((sum, c) => sum + c.seconds, 0);
  if (loop <= 0) return null;
  let into = ((seconds % loop) + loop) % loop;
  for (const c of p.clips) {
    if (into < c.seconds) return c.clip;
    into -= c.seconds;
  }
  return p.clips[0]?.clip ?? null;
}

/** The line a passenger is saying `seconds` into the ride, if any. */
export function lineAt(id: string, seconds: number): TrainLine | null {
  const into = ((seconds % TRAIN_LINES_LOOP) + TRAIN_LINES_LOOP) % TRAIN_LINES_LOOP;
  return TRAIN_LINES.find((l) => l.by === id && into >= l.at && into < l.at + l.seconds) ?? null;
}

function Passenger({
  placed,
  others,
  secondsRef,
  insideRef,
}: {
  readonly placed: Placed;
  readonly others: ReadonlyMap<string, Placed>;
  readonly secondsRef: { readonly current: number };
  readonly insideRef: { readonly current: boolean };
}): React.JSX.Element {
  const { passenger: p } = placed;
  const motion = useMemo<MotionRef>(() => {
    const to = p.facesId === undefined ? undefined : others.get(p.facesId);
    const lookAt =
      to === undefined
        ? null
        : { x: to.x, y: LOOK_HEIGHT_M - (to.seated ? SEATED_DROP_M : 0), z: to.z };
    return {
      current: {
        x: placed.x,
        z: placed.z,
        facing: placed.facing,
        speed: 0,
        action: null,
        clip: clipAt(p, 0),
        rest: placed.seated ? railSeatFrame(placed.x, placed.z, placed.facing) : null,
        aboard: placed.seated,
        expression: p.expression ?? null,
        lookAt,
      },
    };
  }, [placed, p, others]);
  const [line, setLine] = useState<TrainLine | null>(null);
  const shown = useRef<TrainLine | null>(null);
  useFrame(() => {
    const seconds = secondsRef.current;
    const m = motion.current;
    m.clip = clipAt(p, seconds);
    const said = lineAt(p.id, seconds);
    m.talk = said === null ? 0 : 0.35 + 0.35 * Math.abs(Math.sin(seconds * 11));
    /* A bubble is for whoever is in the car with them: none through the glass. */
    const now = insideRef.current ? said : null;
    if (now !== shown.current) {
      shown.current = now;
      setLine(now);
    }
  });
  const head = placed.seated ? 1.32 : 1.72;
  return (
    <group>
      <CharacterRig
        characterId={p.who}
        motion={motion}
        bands={RIDER_LOD_BANDS}
        carrying={p.holding === undefined ? undefined : [p.holding]}
      />
      {line === null ? null : (
        <OverHead position={[placed.x, head, placed.z]}>
          <SpeechBubble
            text={line.text}
            tail="centre"
            tone={line.tone}
            testId={`ride-line-${p.id}`}
          />
        </OverHead>
      )}
    </group>
  );
}

export function RideCast({
  secondsRef,
  insideRef,
}: {
  readonly secondsRef: { readonly current: number };
  readonly insideRef: { readonly current: boolean };
}): React.JSX.Element {
  const placed = useMemo(() => TRAIN_PASSENGERS.map(place), []);
  const others = useMemo(() => new Map(placed.map((p) => [p.passenger.id, p])), [placed]);
  return (
    <group>
      {placed.map((p) => (
        <Passenger
          key={p.passenger.id}
          placed={p}
          others={others}
          secondsRef={secondsRef}
          insideRef={insideRef}
        />
      ))}
    </group>
  );
}
