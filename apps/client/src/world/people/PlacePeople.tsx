/**
 * The people in a place: one component for every venue (IDEAS.md R-22).
 *
 * Given a place's crowd (`packages/content/src/city/people.ts`) it draws
 * everyone in it on the cast's own clips: people at their posts, visitors
 * seated by `crowdPlan.ts` (a seat before standing, no clumps), and walkers
 * on their loops. One walker can be an escort (R-23): asked to lead, they
 * leave the loop, walk to the player, and lead them along a clear route to
 * where they need to be, stopping to wait if the player falls behind, then
 * go back to the loop. A place whose crowd has a `bustle` also gets its
 * passing crowd (`PlaceBustle.tsx`), drawn instanced round all of these.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import {
  strangerFor,
  type InteriorObjectDef,
  type LodBands,
  type PlaceCrowdDef,
  type QueueDef,
  type RoundsDef,
  type StanderDef,
} from '@roomate/content';
import { CharacterRig, type Motion, type MotionRef } from '../../scene/CharacterRig.tsx';
import { placeVisitors, type Placement } from './crowdPlan.ts';
import { seatedFrame } from './visitorSeat.ts';
import { useProfile } from '../../state/profile.ts';
import { roundsPlan, roundsPose } from './rounds.ts';
import { escortStep, type EscortState } from './escort.ts';
import { queuePose } from './queue.ts';
import { PlaceBustle } from './PlaceBustle.tsx';

/** How quickly a walker turns onto a new heading, per second. */
const TURN_RATE = 7;
const DEG = Math.PI / 180;

/** Somebody standing at their post, or in their place in a queue. */
export function Posted({
  def,
  bands,
}: {
  readonly def: StanderDef;
  readonly bands?: LodBands | undefined;
}): React.JSX.Element {
  const player = useProfile((state) => state.characterId);
  const motion = useMemo<MotionRef>(
    () => ({
      current: {
        x: def.x,
        z: def.z,
        facing: def.facing * DEG,
        speed: 0,
        action: def.busy ? 'stand-use' : null,
      },
    }),
    [def],
  );
  return (
    <CharacterRig
      unseen
      characterId={strangerFor(def.model, player)}
      motion={motion}
      {...(bands === undefined ? {} : { bands })}
      build={def.build}
      worn={def.worn}
    />
  );
}

/** A visitor where the plan put them: settled on a seat, or standing. */
function Visitor({
  place,
  objects,
  bands,
}: {
  readonly place: Placement;
  readonly objects: readonly InteriorObjectDef[];
  readonly bands: LodBands | undefined;
}): React.JSX.Element {
  const player = useProfile((state) => state.characterId);
  const motion = useMemo<MotionRef>(() => {
    if (place.kind === 'seat') {
      const frame = seatedFrame(place, objects);
      return {
        current: {
          x: place.anchor.x,
          z: place.anchor.z,
          facing: frame.facing,
          speed: 0,
          action: place.anchor.pose,
          rest: frame,
        },
      };
    }
    return {
      current: {
        x: place.x,
        z: place.z,
        facing: place.facing * DEG,
        speed: 0,
        action: place.visitor.busy === true ? 'stand-use' : null,
      },
    };
  }, [place, objects]);
  return (
    <CharacterRig
      unseen
      characterId={strangerFor(place.visitor.model, player)}
      motion={motion}
      {...(bands === undefined ? {} : { bands })}
      build={place.visitor.build}
    />
  );
}

/** One customer in a queue, placed from the clock by `queue.ts`. */
function Queuer({
  def,
  index,
  bands,
}: {
  readonly def: QueueDef;
  readonly index: number;
  readonly bands: LodBands | undefined;
}): React.JSX.Element | null {
  const player = useProfile((state) => state.characterId);
  const clock = useRef(0);
  const start = queuePose(def, index, 0);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: 0,
    action: start.busy ? 'stand-use' : null,
  });
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    const pose = queuePose(def, index, clock.current);
    const m = motion.current;
    m.x = pose.x;
    m.z = pose.z;
    m.speed = pose.speed;
    m.action = pose.busy ? 'stand-use' : null;
    const turn = Math.atan2(Math.sin(pose.facing - m.facing), Math.cos(pose.facing - m.facing));
    m.facing += turn * MathUtils.clamp(dt * TURN_RATE, 0, 1);
  });
  const who = def.people[index];
  if (who === undefined) return null;
  return (
    <CharacterRig
      unseen
      characterId={strangerFor(who.model, player)}
      motion={motion}
      {...(bands === undefined ? {} : { bands })}
      build={who.build}
    />
  );
}

/** Where the player is, and where an escort is taking them. Null: nobody is being led. */
export interface LeadRequest {
  readonly route: string;
  readonly player: MotionRef;
}

/** Somebody walking a loop, from where `offset` seconds puts them; maybe the escort. */
function Walker({
  def,
  offset,
  crowd,
  lead,
  bands,
}: {
  readonly def: RoundsDef;
  readonly offset: number;
  readonly crowd: PlaceCrowdDef;
  readonly lead: LeadRequest | null;
  readonly bands: LodBands | undefined;
}): React.JSX.Element {
  const player = useProfile((state) => state.characterId);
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
  const escort = crowd.escort?.walkerId === def.id ? crowd.escort : undefined;
  const state = useRef<EscortState>({ phase: 'rounds', leg: 0 });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const m = motion.current;
    let target: { x: number; z: number; facing: number; speed: number; busy: boolean };

    const route = escort !== undefined && lead !== null ? escort.routes[lead.route] : undefined;
    const home = roundsPose(plan, def.pace, clock.current);
    if (escort !== undefined && (route !== undefined || state.current.phase !== 'rounds')) {
      const step = escortStep(state.current, {
        at: { x: m.x, z: m.z, facing: m.facing, speed: m.speed, busy: m.action !== null },
        player: lead === null ? null : lead.player.current,
        route: route ?? [],
        home,
        pace: escort.pace,
        waitBeyond: escort.waitBeyond,
        dt,
      });
      state.current = step.state;
      target = step.pose;
    } else {
      clock.current += dt;
      target = roundsPose(plan, def.pace, clock.current);
    }

    m.x = target.x;
    m.z = target.z;
    m.speed = target.speed;
    m.action = target.busy ? 'stand-use' : null;
    const turn = Math.atan2(Math.sin(target.facing - m.facing), Math.cos(target.facing - m.facing));
    m.facing += turn * MathUtils.clamp(dt * TURN_RATE, 0, 1);
  });

  return (
    <CharacterRig
      unseen
      characterId={strangerFor(def.model, player)}
      motion={motion}
      {...(bands === undefined ? {} : { bands })}
      build={def.build}
      worn={def.worn}
    />
  );
}

/**
 * Everyone in a place. Walkers start a different way round their loops, so
 * a player walking in never finds them all stood still at once.
 */
export function PlacePeople({
  crowd,
  lead = null,
  bands,
}: {
  readonly crowd: PlaceCrowdDef;
  readonly lead?: LeadRequest | null;
  /** From how far off they are drawn lighter: a street's own distances, for a place out of doors. */
  readonly bands?: LodBands | undefined;
}): React.JSX.Element {
  /* Drawn with the passing crowd, all of them, where the place asks for it. */
  const apart = crowd.together !== true;
  const placed = useMemo(() => (apart ? placeVisitors(crowd) : []), [crowd, apart]);
  return (
    <>
      {(apart ? crowd.posted : []).map((def) => (
        <Posted key={def.id} def={def} bands={bands} />
      ))}
      {placed.map((place) => (
        <Visitor
          key={place.visitor.id}
          place={place}
          objects={crowd.interior.objects}
          bands={bands}
        />
      ))}
      {(crowd.queues ?? []).flatMap((queue) =>
        queue.people.map((who, i) => <Queuer key={who.id} def={queue} index={i} bands={bands} />),
      )}
      {crowd.walkers.map((def, i) => (
        <Walker key={def.id} def={def} offset={i * 9} crowd={crowd} lead={lead} bands={bands} />
      ))}
      {crowd.bustle === undefined ? null : <PlaceBustle crowd={crowd} />}
    </>
  );
}
