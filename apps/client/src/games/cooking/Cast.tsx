/**
 * Who is in the kitchen: the cook, the flatmate who pushes the food at him
 * and will not slow down, the one who thinks it wants more heat, and
 * Tuesday, on the rug, waiting for what falls.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, MeshStandardMaterial, type Group } from 'three';
import {
  COOKING,
  COOK_BODIES,
  COOK_CUTS,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { cookStance, cookedPlate, fedPast, gasUp, stoolHop } from '@roomate/sim';
import { CatRig } from '../../scene/CatRig.tsx';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import {
  knifeDown,
  knifeHold,
  knifeLaid,
  newHold,
  panHold,
  pointing,
  spoonHold,
  spoonLaid,
  steadyHold,
} from './cookHands.ts';
import { COOK_TOOLS, PUSHER_LONG, SPOON_LONG } from './cookTools.ts';
import { thickOf } from './cutShapes.ts';
import { HeldTool } from './heldTool.ts';
import { knifeShape, stirrerShape, stoolShape } from './kitchenShapes.ts';
import { KITCHEN, boardPlace } from './look.ts';
import { ease, pawTargets, standing } from '../kit/index.ts';
import { PAN_TAKEN, panTip, type CookFrame, type FrameRef } from './frame.ts';

/** The hop onto the stool, seconds, once the gas is lit. */
const HOP_SECONDS = 0.62;
/** Seconds after the last stir that the pan is back on the ring and his paws are his own. */
const DOWNED_AFTER = PAN_TAKEN + 1.5;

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
    return grade === 'good' ? 'proud' : grade === 'fine' ? 'side-eye' : 'deadpan';
  }
  if (now.sincePaw < 1.4 || now.sinceOver < 0.8) return 'gasp';
  if (now.sinceBurnt < 1.4) return 'gasp';
  if (now.sinceGas < 1.6) return 'surprised';
  if (catching(now)) return 'nervous';
  return now.sinceEven < 0.7 ? 'happy' : 'neutral';
}

/** How high the top of the food is over the board, metres. */
function loadHigh(itemId: string | undefined): number {
  const form = itemId === undefined ? undefined : COOK_CUTS[itemId]?.form;
  return (form === undefined ? KITCHEN.food : thickOf(form)) * 2;
}

/** Seconds the spoon can lie still before the paw has something better to do. */
const STILL = 0.9;

function Cook({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top, knifeZ } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  const motion = useRef<Motion>(standing(0, 0, 0));
  const body = useRef<Group>(null);
  const still = useRef({ x: 0, y: 0, seconds: 99 });
  const off = useRef(1);
  const kit = useMemo(() => {
    const steel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4 });
    const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    const shapes = {
      knife: knifeShape(),
      spoon: stirrerShape(SPOON_LONG, false),
      stool: stoolShape(Math.max(0.04, stance.liftM)),
    };
    const steady = newHold();
    const handle = newHold();
    return {
      shapes,
      materials: [steel, wood],
      knife: new HeldTool(COOK_TOOLS.knife, shapes.knife, steel),
      spoon: new HeldTool(COOK_TOOLS.spoon, shapes.spoon, wood),
      steady,
      steadies: { thing: null, ...steady },
      handle,
      /* No shape: the pan and what is in it are the kitchen's to draw. */
      lifts: { thing: COOK_TOOLS.pan, ...handle },
    };
  }, [stance]);
  useEffect(
    () => () => {
      for (const shape of Object.values(kit.shapes)) shape.dispose();
      for (const material of kit.materials) material.dispose();
    },
    [kit],
  );
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const { knife, spoon, steady } = kit;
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
    }

    const load = state.board[state.load];
    const past = load === undefined ? 0 : fedPast(state);
    knifeLaid(knife.laid, top, knifeZ);
    knifeHold(knife.work, top, knifeZ, knifeDown(now.sinceCut), load !== undefined);
    const right = knife.step(up && !plated, delta);

    /* His left paw stirs when there is stirring to do, and keeps the food still when there is not. */
    const s = still.current;
    const moved = Math.hypot(state.spoon.x - s.x, state.spoon.y - s.y) > 0.05;
    s.seconds = moved ? 0 : s.seconds + delta;
    s.x = state.spoon.x;
    s.y = state.spoon.y;
    const here = load !== undefined && past > -1.2;
    const stirs =
      up && !plated && state.heated && (s.seconds < STILL || (state.pieces.length > 0 && !here));
    spoonLaid(spoon.laid, top);
    spoonHold(spoon.work, top, state.spoon, 0);
    const spoons = spoon.step(stirs, delta);

    /* Near its end what is under the knife is his paw, so he takes it away. */
    const left = load === undefined ? 0 : load.length - past;
    off.current = ease(off.current, here && left > 1.1 && now.sincePaw > 0.8 ? 0 : 1, 14, delta);
    steadyHold(steady, top, knifeZ, loadHigh(load?.itemId), off.current);
    panHold(kit.handle, top, panTip(now));
    const lifting = plated && state.heated && now.sincePlated < DOWNED_AFTER;
    const free = lifting ? kit.lifts : up && !plated && load !== undefined ? kit.steadies : null;
    const has = spoons ?? (spoon.busy ? null : free);
    me.led = right === null && has === null ? null : { right, left: has };

    /* He watches what is about to go wrong. The rig works in his own frame. */
    const chopping = load !== undefined && past > -0.4 && !catching(now);
    const at = plated || !up ? CAMERA_LOOK : chopping ? BOARD_LOOK : PAN_LOOK;
    me.lookAt = { x: at.x - stance.x, y: at.y + top - hop.feet, z: at.z - stance.z };
    me.clip =
      plated && now.sincePlated > DOWNED_AFTER + 0.3 && cookedPlate(state).grade === 'good'
        ? 'cheer'
        : null;
  });
  return (
    <>
      <mesh geometry={kit.shapes.stool} position={[stance.x, 0, stance.z]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.6} />
      </mesh>
      <group ref={body}>
        <CharacterRig characterId={characterId} motion={motion} player />
      </group>
      <primitive object={kit.knife.lying} />
      <primitive object={kit.spoon.lying} />
    </>
  );
}

/** Where he looks, up from the worktop: well past the food, so his face stays in the light. */
const BOARD_LOOK = { x: -0.4, y: 0.42, z: 1.5 };
const PAN_LOOK = { x: KITCHEN.pan.x * 2, y: 0.5, z: 1.6 };
const CAMERA_LOOK = { x: 0, y: 1.1, z: 3 };

/** The two either side of him, metres across: shoulder to shoulder behind the same worktop. */
const BESIDE = 0.68;
/** Where the helper hangs about, half in the picture, when he is not helping. */
const LURKS = 0.98;

/** He pushes the food along with a wooden pusher and will not be hurried or slowed. */
function Feeder({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top, knifeZ } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  const x = stance.x - BESIDE;
  const { z } = stance;
  const motion = useRef<Motion>(standing(0, 0, 0.55));
  const reach = useRef(0);
  const kit = useMemo(() => {
    const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    const shape = stirrerShape(PUSHER_LONG, true);
    const mesh = new Mesh(shape, wood);
    mesh.castShadow = true;
    const hold = newHold();
    const rest = newHold();
    rest.at.set(x - 0.08, top, KITCHEN.near + 0.06);
    pointing(rest.turn, 0.3, 0, 1);
    return {
      shape,
      wood,
      hold,
      led: {
        left: { thing: COOK_TOOLS.pusher, ...hold, shape: mesh },
        right: { thing: null, ...rest },
      },
    };
  }, [top, x]);
  useEffect(
    () => () => {
      kit.shape.dispose();
      kit.wood.dispose();
    },
    [kit],
  );
  useFrame((_, delta) => {
    const now = frame.current;
    const { state } = now;
    const me = motion.current;
    const { knife, slice, board } = KITCHEN;
    const load = state.board[state.load];
    const flinch = now.sincePaw < 1.1;
    const feeding = load !== undefined && !flinch && now.running;
    const tail = load === undefined ? 0.4 : (load.length - fedPast(state)) * slice;
    reach.current = ease(reach.current, feeding ? 1 : 0, flinch ? 22 : 6, delta);
    /* The pusher at the back end of the food, its handle back over his own side of the worktop. */
    const behind = boardPlace(knifeZ, Math.min(0.42, Math.max(0.09, tail + 0.012)), 0);
    const { at, turn } = kit.hold;
    at.set(
      -0.34 + (behind.x + 0.34) * reach.current,
      top + board.thick + 0.012 + (1 - reach.current) * 0.17,
      behind.z,
    );
    pointing(turn, at.x + 0.43, at.y - (top + 0.29), at.z - (KITCHEN.near + 0.08));
    const plate = state.phase === 'plate' ? cookedPlate(state) : null;
    me.led = plate === null ? kit.led : null;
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
    const look = plate === null ? { x: knife.x, z: knifeZ } : KITCHEN.plate;
    me.lookAt = { x: look.x - x, y: top + 0.3 - stance.liftM, z: look.z + 0.5 - z };
  });
  return (
    <group position={[x, stance.liftM, z]}>
      <CharacterRig characterId={characterId} motion={motion} framed />
    </group>
  );
}

/** In from the side, a paw on the knob, and out again very pleased. */
function Helper({ frame, characterId }: RoleProps): React.JSX.Element {
  const { top } = frame.current;
  const stance = useMemo(
    () => cookStance(COOK_BODIES[characterId], top, KITCHEN.near),
    [characterId, top],
  );
  const grip = useMemo(() => pawTargets(), []);
  const motion = useRef<Motion>(standing(0, 0, -0.55));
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
    <>
      <Cook frame={frame} characterId={characterId} />
      <Feeder frame={frame} characterId={pushes ?? 'freeloader'} />
      <Helper frame={frame} characterId={helps ?? 'bosslady'} />
      <Cat frame={frame} />
    </>
  );
}
