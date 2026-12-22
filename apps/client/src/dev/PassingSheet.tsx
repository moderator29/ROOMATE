/**
 * Dev only: two raccoons walking at each other down the flat's corridor, for
 * judging how they pass. The household's own rules walk them
 * (`stepAgents`): nothing here says who gives way.
 *
 * `?passing=<character>,<character>`: how the two are drawn; the second came
 * into the corridor later. The clock is the page's (`window.roomateStep`),
 * so a picture is the same frame every time.
 */

import { Suspense, useEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CLOCK, FLAT_3B, ROOMMATES, type CharacterId } from '@roomate/content';
import {
  buildObstacles,
  createAgents,
  createClock,
  createHousehold,
  createRng,
  findPath,
  navGridFor,
  stepAgents,
  tickClock,
  type Agent,
  type AgentsState,
} from '@roomate/sim';
import { Apartment } from '../scene/Apartment.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { followStep } from '../scene/drawnFollow.ts';
import { MakeWay } from '../scene/MakeWay.tsx';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

const CORRIDOR_Z = 5.5;
const EYE_X = 3.6;
const LOOK_X = 7.4;
const OBSTACLES = buildObstacles(FLAT_3B);
/** Where each starts, what they are after at the other end, and how long they have been in there. */
const TRIPS = [
  { x: 5.4, objectId: 'fridge', verb: 'raid', since: 2 },
  { x: 10, objectId: 'bed-a', verb: 'sleep', since: 0 },
] as const;

function start(): AgentsState {
  const state = createAgents(FLAT_3B, createRng(1), undefined, ROOMMATES.slice(0, TRIPS.length));
  const agents = state.agents.map((agent, i): Agent => {
    const trip = TRIPS[i];
    const to = FLAT_3B.objects.find(({ id }) => id === trip?.objectId)?.interactAt;
    if (trip === undefined || to === undefined) return agent;
    const from = { x: trip.x, z: CORRIDOR_Z };
    return {
      ...agent,
      mover: { ...from, facing: ((i === 0 ? 1 : -1) * Math.PI) / 2, speed: 0 },
      activity: 'walking',
      targetObjectId: trip.objectId,
      verb: trip.verb,
      path: findPath(navGridFor(FLAT_3B), from, to),
      passageMinutes: trip.since,
    };
  });
  return { ...state, agents };
}

function Framing(): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(EYE_X, 1.75, CORRIDOR_Z);
    camera.lookAt(LOOK_X, 0.6, CORRIDOR_Z);
  }, [camera]);
  return null;
}

function Household({ flat }: { readonly flat: RefObject<AgentsState> }): null {
  const rest = useRef({ clock: createClock(1, 12), household: createHousehold() });
  useFrame((_, delta) => {
    const { clock: previousClock, household } = rest.current;
    const clock = tickClock(previousClock, delta);
    const out = stepAgents(flat.current, {
      clock,
      previousClock,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: null,
      dtSeconds: delta,
      dtMinutes: (delta / CLOCK.secondsPerSimHour) * 60,
    });
    flat.current = out.state;
    rest.current = { clock, household: out.household };
  }, -3);
  return null;
}

function Walker({
  who,
  index,
  flat,
}: {
  readonly who: CharacterId;
  readonly index: number;
  readonly flat: RefObject<AgentsState>;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x: TRIPS[index]?.x ?? 0,
    z: CORRIDOR_Z,
    facing: ((index === 0 ? 1 : -1) * Math.PI) / 2,
    speed: 0,
    action: null,
  });
  useFrame((_, delta) => {
    const agent = flat.current.agents[index];
    if (agent !== undefined) {
      Object.assign(motion.current, followStep(motion.current, agent.mover, delta));
    }
  }, -2);
  return <CharacterRig characterId={who} motion={motion} makesWay />;
}

export function PassingSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const [first = 'freeloader', second = 'gymbro'] = (query.get('passing') ?? '')
    .split(',')
    .filter((id) => id !== '') as CharacterId[];
  const focus = useRef<[number, number, number]>([LOOK_X, 0, CORRIDOR_Z]);
  const flat = useRef<AgentsState>(start());
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc7ba' }}>
      <Canvas camera={{ fov: 50, near: 0.1, far: 60 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#cfc7ba']} />
        <StudioLights />
        <Framing />
        <Stepper />
        <Suspense fallback={null}>
          <Apartment apartment={FLAT_3B} focusRef={focus} />
          <Household flat={flat} />
          <MakeWay interior={FLAT_3B} />
          <Walker who={first} index={0} flat={flat} />
          <Walker who={second} index={1} flat={flat} />
        </Suspense>
      </Canvas>
    </div>
  );
}
