/**
 * Who is in the kitchen: the cook, the flatmate who pushes the food at him
 * and will not slow down, the one who thinks it wants more heat, and
 * Tuesday, on the rug, waiting for what falls.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Vector3, type Group, type Mesh } from 'three';
import {
  COOKING,
  COOK_BODIES,
  COOK_STANCE,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { cookStance, cookedPlate, fedPast, gasUp, stoolHop } from '@roomate/sim';
import { CatRig } from '../../scene/CatRig.tsx';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { CharacterEnvIntensity } from '../../scene/lighting/characterEnv.ts';
import { knifeDown, knifeWrist, spoonEnd, spoonWrist } from './cookHands.ts';
import { knifeShape, stirrerShape, stoolShape } from './kitchenShapes.ts';
import { KITCHEN } from './look.ts';
import { ease, type CookFrame, type FrameRef } from './frame.ts';
import { knifeInPaw, newHold, stirrerInPaw } from './toolAtPaw.ts';

/** He is the one to watch, so the lamp holds on his fur a little more than on theirs. */
const COOK_LIGHT = 0.58;
const LAMPLIGHT = 0.5;
/** The hop onto the stool, seconds, once the gas is lit. */
const HOP_SECONDS = 0.62;
/** After the plate is down: the tools go down and his paws are his own. */
const DOWNED_AFTER = 1.2;

const standing = (): Motion => ({ x: 0, z: 0, facing: 0, speed: 0, action: null });

interface RoleProps {
  readonly frame: FrameRef;
  readonly characterId: CharacterId;
}

/** Whether anything he can still save is catching. */
function catching(now: CookFrame): boolean {
  return now.state.pieces.some(
    (one) => !one.over && one.sat > 60 && one.done > 1.05 && one.done < COOKING.done.burnt,
  );
}

function cookFace(now: CookFrame): Expression {
  if (now.state.phase === 'plate') {
    const { grade } = cookedPlate(now.state);
    if (now.sincePlated < 0.9) return 'nervous';
    return grade === 'good' ? 'proud' : grade === 'fine' ? 'nervous' : 'embarrassed';
  }
  if (now.sincePaw < 1.4 || now.sinceOver < 0.8) return 'gasp';
  if (now.sinceBurnt < 1.4) return 'frustrated';
  if (now.sinceGas < 1.6) return 'surprised';
  if (catching(now)) return 'nervous';
  return now.sinceEven < 0.7 ? 'happy' : 'neutral';
}

const end = new Vector3();

function Cook({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  /* His wrists as the rig takes them, left then right; how each is turned goes with it. */
  const holds = useMemo(() => ({ left: newHold(), right: newHold() }), []);
  const grip = useMemo<[Vector3, Vector3]>(() => [holds.left.at, holds.right.at], [holds]);
  const motion = useRef<Motion>(standing());
  const body = useRef<Group>(null);
  const knife = useRef<Group>(null);
  const spoon = useRef<Group>(null);
  const lift = useRef(0);
  const shapes = useMemo(
    () => ({
      knife: knifeShape(),
      spoon: stirrerShape(0.33, false),
      stool: stoolShape(Math.max(0.04, stance.liftM)),
    }),
    [stance],
  );
  useEffect(
    () => () => {
      for (const shape of Object.values(shapes)) shape.dispose();
    },
    [shapes],
  );
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const { board, pan, knife: cut } = KITCHEN;
    const me = motion.current;
    const plated = state.phase === 'plate';
    me.expression = cookFace(now);

    /* Down there until the gas is lit; then up. */
    const share = now.sinceStart / HOP_SECONDS;
    const hop = stoolHop(stance.liftM, share);
    const up = stance.liftM <= 0 || share >= 1;
    const g = body.current;
    if (g !== null) {
      g.position.set(stance.x, hop.feet, stance.z);
      g.scale.set(1 + (1 - hop.tall) * 0.5, hop.tall, 1 + (1 - hop.tall) * 0.5);
      g.rotation.x = ease(g.rotation.x, up ? COOK_STANCE.lean : 0, 9, delta);
    }

    const downed = plated && now.sincePlated > DOWNED_AFTER;
    const { left, right } = holds;
    knifeWrist(
      right.at,
      top,
      stance.wristZ,
      knifeDown(now.sinceCut),
      state.load < state.board.length,
    );
    /* Tip up while it waits, flat to the board as it lands, and turned enough to be seen. */
    right.turn.setFromEuler(
      knifeTurn.set(0.04 - 0.24 * (1 - knifeDown(now.sinceCut)), 0.3, 0, 'YXZ'),
    );
    lift.current = ease(lift.current, plated ? 1 : 0, 6, delta);
    spoonEnd(end, top, state.spoon, lift.current);
    spoonWrist(left.at, top, stance.wristZ, end);

    if (knife.current !== null) {
      if (downed || !up) {
        /* On its side on the board. */
        knife.current.position.set(cut.x, top + board.thick + 0.012, cut.z - 0.06);
        knife.current.rotation.set(0, 0.25, Math.PI / 2);
      } else knifeInPaw(knife.current, right);
    }
    if (spoon.current !== null) {
      if (downed || !up) {
        spoon.current.position.set(pan.x - 0.06, top + pan.sits + 0.03, pan.z - 0.02);
        spoon.current.rotation.set(-0.35, 0, -1.2);
      } else stirrerInPaw(spoon.current, end, left);
    }

    /* He watches what is about to go wrong. The rig works in his own frame. */
    const load = state.board[state.load];
    const chopping = load !== undefined && fedPast(state) > -0.4 && !catching(now);
    const at = plated || !up ? CAMERA_LOOK : chopping ? BOARD_LOOK : PAN_LOOK;
    me.lookAt = { x: at.x - stance.x, y: at.y + top - hop.feet, z: at.z - stance.z };
    me.grip = downed || !up ? null : grip;
    me.clip =
      plated && now.sincePlated > 1.4 && cookedPlate(state).grade === 'good' ? 'cheer' : null;
  });
  return (
    <>
      <mesh geometry={shapes.stool} position={[stance.x, 0, stance.z]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.6} />
      </mesh>
      <group ref={body}>
        <CharacterEnvIntensity.Provider value={COOK_LIGHT}>
          <CharacterRig characterId={characterId} motion={motion} player />
        </CharacterEnvIntensity.Provider>
      </group>
      <group ref={knife}>
        <mesh geometry={shapes.knife} castShadow>
          <meshStandardMaterial vertexColors roughness={0.3} metalness={0.4} />
        </mesh>
      </group>
      <group ref={spoon}>
        <mesh geometry={shapes.spoon} castShadow>
          <meshStandardMaterial vertexColors roughness={0.7} />
        </mesh>
      </group>
    </>
  );
}

const knifeTurn = new Euler();
/** Where he looks, up from the worktop: well past the food, so his face stays in the light. */
const BOARD_LOOK = { x: KITCHEN.knife.x * 2.4, y: 0.42, z: 1.5 };
const PAN_LOOK = { x: KITCHEN.pan.x * 2, y: 0.5, z: 1.6 };
const CAMERA_LOOK = { x: 0, y: 0.5, z: 3 };

/** The two either side of him, metres across: shoulder to shoulder behind the same worktop. */
const BESIDE = 0.68;
/** Where the helper hangs about, half in the picture, when he is not helping. */
const LURKS = 0.98;

/** He pushes the food along with a wooden pusher and will not be hurried or slowed. */
function Feeder({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  const hold = useMemo(() => newHold(), []);
  const grip = useMemo<[Vector3, Vector3]>(() => [new Vector3(), hold.at], [hold]);
  const motion = useRef<Motion>({ ...standing(), facing: 0.55 });
  const tool = useRef<Mesh>(null);
  const reach = useRef(0);
  const shape = useMemo(() => stirrerShape(0.34, true), []);
  useEffect(
    () => () => {
      shape.dispose();
    },
    [shape],
  );
  const x = stance.x - BESIDE;
  const { z } = stance;
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const me = motion.current;
    const { knife, slice, board } = KITCHEN;
    const load = state.board[state.load];
    const flinch = now.sincePaw < 1.1;
    const feeding = load !== undefined && !flinch && now.running;
    const tail = load === undefined ? -0.72 : knife.x + (fedPast(state) - load.length) * slice;
    reach.current = ease(reach.current, feeding ? 1 : 0, flinch ? 22 : 6, delta);
    /* The pusher at the back end of the food; his wrist behind it, over the end of the worktop. */
    const behind = Math.max(-0.78, tail - 0.012);
    end.set(
      -0.72 + (behind + 0.72) * reach.current,
      top + board.thick + 0.008 + (1 - reach.current) * 0.2,
      knife.z,
    );
    hold.at.set(end.x * 0.4 - 0.33, end.y + 0.15, stance.wristZ - 0.02);
    if (tool.current !== null) stirrerInPaw(tool.current, end, hold);
    grip[0].set(-0.5, top + 0.03, stance.wristZ - 0.03);
    const plate = state.phase === 'plate' ? cookedPlate(state) : null;
    me.grip = plate === null ? grip : null;
    if (tool.current !== null) tool.current.visible = plate === null;
    me.expression = flinch
      ? 'gasp'
      : plate !== null
        ? plate.grade === 'poor'
          ? 'laughing'
          : 'hungry'
        : now.sinceOver < 1.6 || now.sinceBurnt < 1.6
          ? 'smug'
          : 'cheeky';
    me.clip = plate?.grade === 'poor' && now.sincePlated > 1.1 ? 'laugh' : null;
    const at = plate === null ? knife : KITCHEN.plate;
    me.lookAt = { x: at.x - x, y: top + 0.3 - stance.liftM, z: at.z + 0.5 - z };
  });
  return (
    <>
      <group position={[x, stance.liftM, z]}>
        <CharacterRig characterId={characterId} motion={motion} framed />
      </group>
      <mesh ref={tool} geometry={shape} castShadow>
        <meshStandardMaterial vertexColors roughness={0.7} />
      </mesh>
    </>
  );
}

/** In from the side, a paw on the knob, and out again very pleased. */
function Helper({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  const grip = useMemo<[Vector3, Vector3]>(() => [new Vector3(), new Vector3()], []);
  const motion = useRef<Motion>({ ...standing(), facing: -0.55 });
  const body = useRef<Group>(null);
  const { z } = stance;
  const near = stance.x + BESIDE + 0.03;
  const x = useRef(LURKS);
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const me = motion.current;
    const up = gasUp(state);
    const plate = state.phase === 'plate' ? cookedPlate(state) : null;
    const comes = state.heated && state.tick > state.helpAt - 50 && state.tick < state.helpAt + 110;
    const here = plate !== null || comes;
    x.current = ease(x.current, here ? near : LURKS, 5, delta);
    body.current?.position.set(x.current, stance.liftM, z);
    grip[0].set(x.current + 0.12, top + 0.03, stance.wristZ - 0.04);
    grip[1].set(KITCHEN.pan.x + 0.21, top + 0.05, stance.wristZ);
    me.grip = here && plate === null ? grip : null;
    me.expression = up
      ? 'smug'
      : plate === null
        ? 'neutral'
        : ({ good: 'starstruck', fine: 'suspicious', poor: 'disgusted' } as const)[plate.grade];
    const at = plate === null ? KITCHEN.pan : KITCHEN.plate;
    me.lookAt = { x: at.x - x.current, y: top + 0.25 - stance.liftM, z: at.z + 0.5 - z };
  });
  return (
    <group ref={body}>
      <CharacterRig characterId={characterId} motion={motion} framed />
    </group>
  );
}

/** Tuesday sits on the rug and watches the edge of the worktop. She is not often disappointed. */
function Cat({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const [eats, setEats] = useState(false);
  useFrame(() => {
    const dropped = frame.current.over.size > 0;
    if (dropped !== eats) setEats(dropped);
  });
  return <CatRig clip={eats ? 'eat' : 'sit'} position={[-0.34, 0, 1.3]} facing={2.5} />;
}

export function Cast({ frame, characterId }: RoleProps): React.JSX.Element {
  /* Whoever the player is not: one to push, one to help. */
  const [pushes, helps] = (['freeloader', 'bosslady', 'rider'] as const).filter(
    (one) => one !== characterId,
  );
  return (
    <CharacterEnvIntensity.Provider value={LAMPLIGHT}>
      <Cook frame={frame} characterId={characterId} />
      <Feeder frame={frame} characterId={pushes ?? 'freeloader'} />
      <Helper frame={frame} characterId={helps ?? 'bosslady'} />
      <Cat frame={frame} />
    </CharacterEnvIntensity.Provider>
  );
}
