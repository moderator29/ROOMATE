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

import { createContext, useContext, useMemo, useRef, useState } from 'react';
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
import { AfterDoor, CameLate } from '../../perf/AfterDoor.tsx';
import { usePlace } from '../place/placeStore.ts';
import { arrivalOrder } from './arrivalOrder.ts';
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
/** Seconds between two walkers' places in their rounds. */
const WALKER_APART_S = 9;

/** From how far off everybody here is drawn lighter; undefined is a room's own distances. */
const Bands = createContext<LodBands | undefined>(undefined);

/**
 * His raccoon. Who was there when the door opened belongs to the place, and if
 * his model is slow he waits until nobody looks; who comes after it fades in.
 */
function Raccoon(
  person: Pick<
    React.ComponentProps<typeof CharacterRig>,
    'characterId' | 'motion' | 'build' | 'worn'
  >,
): React.JSX.Element {
  const late = useContext(CameLate);
  const bands = useContext(Bands);
  return (
    <CharacterRig
      {...(late ? { late } : { unseen: true })}
      {...(bands === undefined ? {} : { bands })}
      {...person}
    />
  );
}

/** Somebody standing at their post, or in their place in a queue. */
export function Posted({ def }: { readonly def: StanderDef }): React.JSX.Element {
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
    <Raccoon
      characterId={strangerFor(def.model, player)}
      motion={motion}
      build={def.build}
      worn={def.worn}
    />
  );
}

/** A visitor where the plan put them: settled on a seat, or standing. */
function Visitor({
  place,
  objects,
}: {
  readonly place: Placement;
  readonly objects: readonly InteriorObjectDef[];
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
    <Raccoon
      characterId={strangerFor(place.visitor.model, player)}
      motion={motion}
      build={place.visitor.build}
    />
  );
}

/** One customer in a queue, placed from the clock by `queue.ts`. */
function Queuer({
  def,
  index,
}: {
  readonly def: QueueDef;
  readonly index: number;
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
  return <Raccoon characterId={strangerFor(who.model, player)} motion={motion} build={who.build} />;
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
}: {
  readonly def: RoundsDef;
  readonly offset: number;
  readonly crowd: PlaceCrowdDef;
  readonly lead: LeadRequest | null;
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
    <Raccoon
      characterId={strangerFor(def.model, player)}
      motion={motion}
      build={def.build}
      worn={def.worn}
    />
  );
}

/** One of them: where they are when the place opens, and how they are drawn. */
interface Someone {
  /** Unlike anybody else's here, staff and visitors alike. */
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly drawn: React.JSX.Element;
}

/**
 * Everyone in a place. Walkers start a different way round their loops, so
 * a player walking in never finds them all stood still at once.
 *
 * The door waits for the few beside him and for nobody else
 * (`arrivalOrder.ts`): forty raccoons were two thirds of the wait for the
 * airport. The others come in after, the nearest first.
 */
export function PlacePeople({
  crowd,
  lead = null,
  bands,
}: {
  readonly crowd: PlaceCrowdDef;
  readonly lead?: LeadRequest | null;
  /** From how far off they are drawn lighter: a street's own distances, for a place as full as one. */
  readonly bands?: LodBands | undefined;
}): React.JSX.Element {
  /* Drawn with the passing crowd, all of them, where the place asks for it. */
  const apart = crowd.together !== true;
  const placed = useMemo(() => (apart ? placeVisitors(crowd) : []), [crowd, apart]);
  /* Where he came in, once: walking about must not call anybody forward. */
  const [landing] = useState(() => usePlace.getState().landing);
  const everyone: readonly Someone[] = [
    ...(apart ? crowd.posted : []).map((def) => ({
      x: def.x,
      z: def.z,
      id: `post ${def.id}`,
      drawn: <Posted def={def} />,
    })),
    ...placed.map((place) => ({
      ...(place.kind === 'seat' ? place.anchor : place),
      id: `visitor ${place.visitor.id}`,
      drawn: <Visitor place={place} objects={crowd.interior.objects} />,
    })),
    ...(crowd.queues ?? []).flatMap((queue) =>
      queue.people.map((who, i) => ({
        ...queuePose(queue, i, 0),
        id: `queue ${who.id}`,
        drawn: <Queuer def={queue} index={i} />,
      })),
    ),
    ...crowd.walkers.map((def, i) => ({
      ...roundsPose(roundsPlan(def), def.pace, i * WALKER_APART_S),
      id: `round ${def.id}`,
      drawn: <Walker def={def} offset={i * WALKER_APART_S} crowd={crowd} lead={lead} />,
    })),
  ];
  const turns = useMemo(
    () => arrivalOrder(everyone, landing),
    // Who is in the place decides it; `everyone` is made anew each time he is drawn.
    [crowd, placed, landing],
  );
  return (
    <Bands value={bands}>
      {everyone.map(({ id, drawn }) => (
        <AfterDoor key={id} turn={turns.get(id) ?? null}>
          {drawn}
        </AfterDoor>
      ))}
      {crowd.bustle === undefined ? null : (
        <AfterDoor turn={0}>
          <PlaceBustle crowd={crowd} />
        </AfterDoor>
      )}
    </Bands>
  );
}
