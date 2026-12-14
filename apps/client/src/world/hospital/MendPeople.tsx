/**
 * The people in the Mend: patients waiting and lying in beds, and the staff
 * walking their rounds.
 *
 * Everybody here is the cast, on the cast's own clips: a patient is a
 * raccoon settled onto a bench seat, a bed or the wheelchair through the
 * same rest anchors a player uses, and a nurse on her rounds is a raccoon
 * whose motion is moved along a loop of stops. Where everyone stands is in
 * `packages/content/src/city/hospital.ts`; this only draws them there.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import {
  MEND_PATIENTS,
  MEND_ROUNDS,
  THE_MEND,
  type PatientDef,
  type RoundsDef,
} from '@roomate/content';
import { restFrame } from '@roomate/sim';
import { CharacterRig, type Motion, type MotionRef } from '../../scene/CharacterRig.tsx';
import { roundsPlan, roundsPose } from './rounds.ts';

/** How quickly a walker turns onto a new heading, per second. */
const TURN_RATE = 7;

/** A patient, settled on their seat or bed and staying there. */
function Patient({ patient }: { readonly patient: PatientDef }): React.JSX.Element | null {
  const anchor = useMemo(
    () => THE_MEND.objects.find((o) => o.id === patient.objectId)?.restAt?.[patient.seat],
    [patient.objectId, patient.seat],
  );
  const motion = useMemo<MotionRef | null>(() => {
    if (anchor === undefined) return null;
    const frame = restFrame(anchor);
    return {
      current: {
        x: anchor.x,
        z: anchor.z,
        facing: frame.facing,
        speed: 0,
        action: anchor.pose,
        rest: frame,
      },
    };
  }, [anchor]);
  if (motion === null) return null;
  return <CharacterRig characterId={patient.model} motion={motion} />;
}

/** Somebody walking a loop of stops, from where `offset` seconds puts them. */
function Walker({
  def,
  offset,
}: {
  readonly def: RoundsDef;
  readonly offset: number;
}): React.JSX.Element {
  const plan = useMemo(() => roundsPlan(def), [def]);
  const clock = useRef(offset);
  const start = roundsPose(plan, def.pace, offset);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: start.speed,
    action: start.busy ? 'stand-use' : null,
  });

  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1);
    const pose = roundsPose(plan, def.pace, clock.current);
    const m = motion.current;
    m.x = pose.x;
    m.z = pose.z;
    m.speed = pose.speed;
    m.action = pose.busy ? 'stand-use' : null;
    const turn = Math.atan2(Math.sin(pose.facing - m.facing), Math.cos(pose.facing - m.facing));
    m.facing += turn * Math.min(1, MathUtils.clamp(delta * TURN_RATE, 0, 1));
  });

  return <CharacterRig characterId={def.model} motion={motion} build={def.build} />;
}

/**
 * Everyone in the Mend. The walkers start a different way round their loops,
 * so a player walking in never finds all three stood still at once.
 */
export function MendPeople(): React.JSX.Element {
  const rounds: readonly RoundsDef[] = Object.values(MEND_ROUNDS);
  return (
    <>
      {MEND_PATIENTS.map((patient) => (
        <Patient key={patient.id} patient={patient} />
      ))}
      {rounds.map((def, i) => (
        <Walker key={def.id} def={def} offset={i * 9} />
      ))}
    </>
  );
}
