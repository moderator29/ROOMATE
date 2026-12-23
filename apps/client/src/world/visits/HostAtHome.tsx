/**
 * The friend whose home this is, while the player is calling on him.
 *
 * He is drawn if he was in when the player came through the door, and stays
 * for the whole visit: a clock that ticks past his bedtime does not take him
 * out of the room. What he does is `stepHost`; this lends it a body.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  HOST_FEEL,
  hostOf,
  interiorAt,
  type HomeGuestDef,
  type HomeHostDef,
  type HostSeat,
  type InteriorDef,
} from '@roomate/content';
import {
  atTable,
  doorAnswer,
  guestsNow,
  restFrameFor,
  stepHost,
  welcomeHost,
  type HostState,
  type RestFrame,
} from '@roomate/sim';
import { CharacterRig, type Motion, type MotionRef } from '../../scene/CharacterRig.tsx';
import { LOOK_HEIGHT_M } from '../../scene/motion.ts';
import { CHARACTER_HEIGHT_M } from '../../scene/normaliseCharacter.ts';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { TalkBubbles, type SaidNow } from '../life/TalkBubbles.tsx';
import { playerLoading } from '../../perf/playerFirst.ts';
import { roomInSight } from '../../perf/worldLoad.ts';
import { timesLetIn } from './callOn.ts';

/** How fast he turns to a new heading, per second. */
const TURN_RATE = 7;
const DEG = Math.PI / 180;
/** A bubble's tail lands this far over his ears, metres. */
const BUBBLE_LIFT_M = 0.28;
/** How long the wave is held before the paw comes down, seconds. */
const WAVE_S = 2.4;

/** A mouth that is saying something, by how long it has been. */
const flap = (seconds: number): number => 0.35 + 0.35 * Math.abs(Math.sin(seconds * 11));

function seatIn(room: InteriorDef, { objectId, index }: HostSeat): RestFrame | null {
  const object = room.objects.find(({ id }) => id === objectId);
  const frame = object === undefined ? undefined : restFrameFor(object, 'sit', index);
  return frame === undefined ? null : atTable(frame, room.objects);
}

const bubble = (key: string, x: number, z: number, text: string): SaidNow => ({
  key,
  x,
  y: CHARACTER_HEIGHT_M + BUBBLE_LIFT_M,
  z,
  text,
  murmur: false,
});

export function HostAtHome({
  place,
  visitor,
}: {
  readonly place: string;
  readonly visitor: MotionRef;
}): React.JSX.Element | null {
  const player = useProfile((state) => state.characterId);
  const host = hostOf(place);
  const room = interiorAt(place);
  /* Who is in is settled as he comes through the door, and holds for the visit. */
  const [met] = useState(() => {
    const { clock } = useGameStore.getState();
    return host !== null && doorAnswer(host, clock) === 'in' ? guestsNow(host, clock) : null;
  });
  if (host === null || room === null || met === null || host.who === player) return null;
  return (
    <>
      <Host host={host} room={room} visitor={visitor} />
      {met.map((guest) =>
        guest.who === player ? null : (
          <Guest key={guest.who} guest={guest} room={room} visitor={visitor} />
        ),
      )}
    </>
  );
}

/** Somebody round at the host's: he looks up when the visitor comes near, and says his piece once. */
function Guest({
  guest,
  room,
  visitor,
}: {
  readonly guest: HomeGuestDef;
  readonly room: InteriorDef;
  readonly visitor: MotionRef;
}): React.JSX.Element {
  const { x, z, facing, rest } = useMemo(() => {
    if (!('objectId' in guest.at))
      return { ...guest.at, facing: guest.at.facing * DEG, rest: null };
    const frame = seatIn(room, guest.at);
    if (frame === null) throw new Error(`${guest.who} has no seat in ${room.name}.`);
    return { ...frame.head, facing: frame.facing, rest: frame };
  }, [guest, room]);
  const motion = useRef<Motion>({ x, z, facing, speed: 0, action: rest && 'sit', rest });
  const talk = useRef<readonly SaidNow[]>([]);
  const since = useRef<number | null>(null);
  useFrame((_, delta) => {
    const him = visitor.current;
    const near = Math.hypot(him.x - x, him.z - z) < HOST_FEEL.guestNotices;
    if (since.current !== null) since.current += Math.min(delta, 0.1);
    else if (near) since.current = 0;
    const saying = since.current !== null && since.current < HOST_FEEL.lineSeconds;
    const m = motion.current;
    m.lookAt = near ? { x: him.x, y: LOOK_HEIGHT_M, z: him.z } : null;
    m.clip = saying ? guest.clip : null;
    m.talk = saying ? flap(since.current ?? 0) : 0;
    talk.current = saying ? [bubble(guest.who, x, z, guest.line)] : [];
  });
  return (
    <>
      <CharacterRig unseen characterId={guest.who} motion={motion} />
      <TalkBubbles talkRef={talk} />
    </>
  );
}

function Host({
  host,
  room,
  visitor,
}: {
  readonly host: HomeHostDef;
  readonly room: InteriorDef;
  readonly visitor: MotionRef;
}): React.JSX.Element {
  const name = useProfile((state) => state.name);
  const visits = Math.max(0, timesLetIn(host.home) - 1);
  const state = useRef<HostState | null>(null);
  state.current ??= welcomeHost(host, name, visits);
  const seat = useMemo(() => seatIn(room, host.seat), [host, room]);
  const motion = useRef<Motion>({
    x: host.welcomeAt.x,
    z: host.welcomeAt.z,
    facing: state.current.facing,
    speed: 0,
    action: null,
  });
  const talk = useRef<readonly SaidNow[]>([]);
  const seen = useRef(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const before = state.current;
    if (before === null) return;
    /* He waits with his hello until the door between them is off the screen. */
    seen.current ||= !playerLoading() && roomInSight();
    if (!seen.current) return;
    const { x, z } = visitor.current;
    const now = stepHost(before, { host, room, visitor: { x, z }, name, visits, dt });
    state.current = now;
    const m = motion.current;
    m.x = now.x;
    m.z = now.z;
    m.speed = now.speed;
    const turn = Math.atan2(Math.sin(now.facing - m.facing), Math.cos(now.facing - m.facing));
    m.facing += turn * (1 - Math.exp(-TURN_RATE * dt));
    m.rest = now.seated ? seat : null;
    const greeting = now.phase === 'welcome' || now.phase === 'goodbye';
    m.clip = now.line === null ? null : now.seated ? 'seated-talk' : 'talk';
    if (greeting && now.seconds < WAVE_S) m.clip = 'wave';
    /* Half the cast have no wave of their own: they say it with both paws. */
    m.clipFallback = 'talk';
    m.lookAt = now.speed > 0 ? null : { x, y: LOOK_HEIGHT_M, z };
    m.talk = now.line === null ? 0 : flap(now.sinceLine);
    talk.current =
      now.line === null ? [] : [bubble(`${host.home}-${String(now.said)}`, now.x, now.z, now.line)];
  });

  return (
    <>
      <CharacterRig unseen characterId={host.who} motion={motion} />
      <TalkBubbles talkRef={talk} />
    </>
  );
}
