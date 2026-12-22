/**
 * Who is up at six: the player under the crates, the flatmate in the van who
 * throws them, the keeper keeping count, and four pigeons with a plan.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PORTER, type CharacterId, type Expression } from '@roomate/content';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../../scene/lighting/characterEnv.ts';
import { VAN } from './bayShapes.ts';
import { LOOK } from './look.ts';
import { BOARD, type PorterFrame } from './frame.ts';

type FrameRef = { readonly current: PorterFrame };

const ease = (from: number, to: number, rate: number, delta: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * delta));

const still = (x: number, z: number, facing: number): Motion => ({
  x,
  z,
  facing,
  speed: 0,
  action: null,
});

/** He is the one to watch, so the morning holds on his fur more than on the others. */
const PORTER_ENV = 0.62;

/** How the porter feels about it. */
function porterFace(now: PorterFrame): Expression {
  if (now.sinceTopple < 1.6) return 'gasp';
  if (now.sinceMiss < 1) return 'frustrated';
  if (Math.abs(now.state.lean) > PORTER.sway.limit * 0.55) return 'nervous';
  if (now.sinceCatch < 0.9) return now.state.run > 0 ? 'proud' : 'happy';
  return now.state.held.length >= 5 ? 'nervous' : 'neutral';
}

function Porter({
  frame,
  characterId,
}: {
  readonly frame: FrameRef;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const grip = useMemo<[Vector3, Vector3]>(() => [new Vector3(), new Vector3()], []);
  const motion = useRef<Motion>({ ...still(0, 0, 0), grip });
  const body = useRef<Group>(null);
  useFrame(({ clock }, delta) => {
    const now = frame.current;
    const { state } = now;
    const me = motion.current;
    const resting = state.phase !== 'van';
    me.speed = Math.abs(state.speed) < 0.12 ? 0 : Math.abs(state.speed);
    const turn = me.speed === 0 ? 0 : Math.sign(state.speed) * Math.min(1, me.speed / 1.2) * 0.75;
    me.facing = ease(me.facing, turn, 12, delta);
    me.expression = porterFace(now);
    me.clip = resting && state.phaseTick > 70 ? 'cheer' : null;
    /* A paw round each grip, going up and down with the board as it tips. */
    const tip = -state.lean * BOARD.gripOut;
    const y = BOARD.sits - BOARD.gripDown - now.bounce * 0.03;
    grip[0].set(state.x + BOARD.gripOut, y + tip, 0.03);
    grip[1].set(state.x - BOARD.gripOut, y - tip, 0.03);
    me.grip = resting && state.phaseTick > 70 ? null : grip;
    /* The load is in his whole body: he leans in under it, gives when one lands, and shakes. */
    const g = body.current;
    if (g !== null) {
      const load = state.phase === 'van' ? state.held.length : 0;
      const shake = load < 3 ? 0 : Math.sin(clock.elapsedTime * 34) * 0.0035 * (load - 2);
      g.position.x = state.x;
      g.rotation.z = ease(g.rotation.z, -state.lean * 0.55, 14, delta) + shake;
      g.rotation.x = ease(g.rotation.x, 0.014 * load + 0.07 * now.bounce, 14, delta);
    }
    const next = state.throws[state.next];
    me.lookAt =
      state.phase === 'van' && next !== undefined && state.phaseTick >= next.tick
        ? { x: next.landsAt, y: 2.5, z: 1.2 }
        : null;
  });
  return (
    <group ref={body}>
      <CharacterEnvIntensity.Provider value={PORTER_ENV}>
        <CharacterRig characterId={characterId} motion={motion} player />
      </CharacterEnvIntensity.Provider>
    </group>
  );
}

/** The flatmate: a dip, a heave, and a look over the edge to see how it went. */
function Thrower({
  frame,
  characterId,
}: {
  readonly frame: FrameRef;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const body = useRef<Group>(null);
  const motion = useRef<Motion>(still(-0.3, VAN.back - 0.55, 0));
  const side = useRef(-1);
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const me = motion.current;
    /* Out from behind the tower, on whichever side the porter is not. */
    if (Math.abs(state.x) > 0.15) side.current = state.x > 0 ? -1 : 1;
    me.x = ease(me.x, side.current * 0.3, 4, delta);
    now.throwSide = -me.x / 0.3;
    const next = state.throws.find((one) => one.tick > state.phaseTick);
    const until =
      next === undefined || state.phase !== 'van' ? 99 : (next.tick - state.phaseTick) / 60;
    const g = body.current;
    if (g !== null) {
      /* Down to lift it, up with it, settle. */
      const dip = until < 0.34 ? 1 - until / 0.34 : 0;
      const up = now.sinceThrow < 0.45 ? Math.sin((Math.PI * now.sinceThrow) / 0.45) : 0;
      g.position.y = VAN.bed - 0.12 * dip + 0.09 * up;
      g.rotation.x = 0.2 * dip - 0.14 * up;
    }
    me.action = until < 0.34 || now.sinceThrow < 0.4 ? 'reach' : null;
    me.expression = now.sinceTopple < 2 || now.sinceMiss < 1.4 ? 'smug' : 'neutral';
    me.clip = now.sinceTopple < 1.8 && now.sinceThrow > 0.5 && until > 0.5 ? 'laugh' : null;
    me.lookAt = { x: state.x, y: 1.5, z: 0 };
  });
  return (
    <group ref={body} position={[0, VAN.bed, 0]}>
      <CharacterRig characterId={characterId} motion={motion} framed />
    </group>
  );
}

function Keeper({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const motion = useRef<Motion>({ ...still(1.62, -0.78, -0.8), nod: 0 });
  const seen = useRef(0);
  useFrame(() => {
    const now = frame.current;
    const me = motion.current;
    me.lookAt = { x: now.state.x, y: 2.1, z: 0 };
    me.expression = now.sinceTopple < 2 ? 'angry' : now.sinceMiss < 1.4 ? 'frustrated' : 'neutral';
    me.clip = now.sinceTopple < 2 ? 'facepalm' : null;
    const { run } = now.state;
    if (run > seen.current) me.nod = (me.nod ?? 0) + 1;
    seen.current = run;
  });
  return <CharacterRig characterId="shopkeeper" motion={motion} framed />;
}

function pigeonShape(): BufferGeometry {
  const paint = (g: BufferGeometry, colour: string): BufferGeometry => {
    const flat = g.toNonIndexed();
    const c = new Color(colour);
    const data = new Float32Array(flat.getAttribute('position').count * 3);
    for (let i = 0; i < data.length; i += 3) data.set([c.r, c.g, c.b], i);
    flat.setAttribute('color', new BufferAttribute(data, 3));
    return flat;
  };
  const body = new SphereGeometry(0.085, 12, 9);
  body.scale(0.8, 0.78, 1.35);
  body.translate(0, 0.135, 0);
  const wing = new SphereGeometry(0.07, 10, 7);
  wing.scale(1.22, 0.72, 1.35);
  wing.translate(0, 0.142, -0.03);
  const neck = new SphereGeometry(0.044, 9, 7);
  neck.scale(1, 1.5, 1);
  neck.translate(0, 0.2, 0.09);
  const head = new SphereGeometry(0.036, 9, 7);
  head.translate(0, 0.262, 0.108);
  const beak = new ConeGeometry(0.011, 0.035, 6);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.257, 0.155);
  const tail = new ConeGeometry(0.05, 0.14, 7);
  tail.scale(1, 1, 0.35);
  tail.rotateX(-Math.PI / 2 - 0.15);
  tail.translate(0, 0.135, -0.15);
  const legs = [-1, 1].map((side) => {
    const leg = new CylinderGeometry(0.006, 0.006, 0.08, 5);
    leg.translate(side * 0.028, 0.04, 0.01);
    return paint(leg, '#c8563f');
  });
  return mergeGeometries([
    paint(body, LOOK.pigeon),
    paint(wing, '#99a2b2'),
    paint(neck, LOOK.pigeonNeck),
    paint(head, '#5c6577'),
    paint(beak, '#2b2b30'),
    paint(tail, '#4b5262'),
    ...legs,
  ]);
}

/** Where each pigeon waits when nothing has been dropped. */
const PERCHES = [
  { x: -1.25, z: 1.75, y: 0 },
  { x: 0.95, z: 2.1, y: 0 },
  { x: 1.35, z: 1.5, y: 0 },
  { x: -0.55, z: 2.35, y: 0 },
] as const;

/** They walk to whatever hits the floor, and peck at it. */
function Pigeons({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const birds = useRef<Group>(null);
  const shape = useMemo(() => pigeonShape(), []);
  useEffect(
    () => () => {
      shape.dispose();
    },
    [shape],
  );
  useFrame(({ clock }, delta) => {
    const now = frame.current;
    const t = clock.elapsedTime;
    birds.current?.children.forEach((bird, i) => {
      const perch = PERCHES[i] ?? PERCHES[0];
      const crumb =
        now.crumbs[(now.crumbs.length - 1 - i * 3 + 72) % Math.max(1, now.crumbs.length)];
      const eats = crumb !== undefined && crumb.age > 0.7 && crumb.load !== 'bricks';
      const toX = eats ? crumb.x + (i - 1.5) * 0.09 : perch.x + Math.sin(t * 0.17 + i * 2) * 0.22;
      const toZ = eats ? crumb.z + 0.14 : perch.z + Math.cos(t * 0.13 + i) * 0.16;
      const dx = toX - bird.position.x;
      const dz = toZ - bird.position.z;
      const far = Math.hypot(dx, dz);
      const pace = Math.min(far, (eats ? 1.5 : 0.28) * delta);
      if (far > 0.04) {
        bird.position.x += (dx / far) * pace;
        bird.position.z += (dz / far) * pace;
        const face = Math.atan2(dx, dz);
        const swing = Math.atan2(
          Math.sin(face - bird.rotation.y),
          Math.cos(face - bird.rotation.y),
        );
        bird.rotation.y += swing * Math.min(1, delta * 6);
      }
      const walking = far > 0.06;
      const peck = Math.max(0, Math.sin(t * (eats ? 9 : 1.7) + i * 1.9));
      bird.rotation.x = walking
        ? Math.sin(t * 16 + i) * 0.07
        : (peck > 0.55 ? 1 : peck) * 0.6 * (eats || peck > 0.8 ? 1 : 0.1);
      /* Startled into the air when the lot comes down. */
      const fright = now.sinceTopple < 0.9 ? Math.sin((Math.PI * now.sinceTopple) / 0.9) : 0;
      bird.position.y = fright * (0.35 + i * 0.12);
    });
  });
  return (
    <group ref={birds}>
      {PERCHES.map((perch, i) => (
        <mesh
          key={i}
          geometry={shape}
          position={[perch.x, 0, perch.z]}
          rotation-y={i * 1.7}
          castShadow
        >
          <meshStandardMaterial vertexColors roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

export function Cast({
  frame,
  characterId,
}: {
  readonly frame: FrameRef;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  return (
    <CharacterEnvIntensity.Provider value={OUTDOOR_ENV_INTENSITY}>
      <Porter frame={frame} characterId={characterId} />
      {/* The one flatmate who would rather throw than carry; somebody else if that is you. */}
      <Thrower frame={frame} characterId={characterId === 'freeloader' ? 'rider' : 'freeloader'} />
      <Keeper frame={frame} />
      <Pigeons frame={frame} />
    </CharacterEnvIntensity.Provider>
  );
}
