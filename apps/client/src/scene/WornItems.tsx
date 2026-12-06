/**
 * The things you bought, on the raccoon.
 *
 * The founder's complaint, in his words: *"wearing a slippers should be
 * wearing it not just stuffs"*. The shop has sold a flat cap, dark shades, a
 * gold chain, rubber gloves, headphones, an umbrella and house slippers since
 * the catalogue was written, and buying one changed a row in a list. This is
 * where it changes the raccoon.
 *
 * Every piece is built out of primitives at real size, in the same chunky
 * low-poly language as the flat's own props — matching apartment reference 04
 * and the character boards: flat saturated colour, no textures, soft edges,
 * nothing smaller than a player can see at the three-quarter camera. There is
 * no new art to download, which means a purchase can never be invisible
 * because an asset is missing.
 *
 * Each piece hangs off a socket rather than a bone: `wearSockets.ts` turns
 * the slot's socket name into a joint and copies that joint's position and
 * rotation each frame, so a cap rides the head through the walk clip without
 * inheriting the skeleton's scale.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshLambertMaterial, Vector3, type Group, type Object3D } from 'three';
import { PROPS, SLOT_SOCKET, worn, type Outfit, type WearSlot } from '@roomate/content';
import { characterFit, followJoint, mountFor, type SocketMount } from './wearSockets.ts';

/**
 * The colours worn things are made of.
 *
 * Read off the character boards: the cap and slippers are the warm wools the
 * raccoons already wear, the chain is the gold the Boss has on, the gloves
 * are the washing-up yellow from the kitchen clutter.
 */
const WEAR = {
  wool: '#7a8b74',
  woolDark: '#5f6e5a',
  lens: '#2b2f2c',
  frame: '#1f2320',
  gold: PROPS.gold,
  rubber: '#f2c23c',
  felt: '#c2614a',
  foam: '#3b3f3a',
  canvas: '#4a6c8c',
} as const;

/** One material per colour, shared by every raccoon wearing that thing. */
const materials = new Map<string, MeshLambertMaterial>();
function matte(colour: string): MeshLambertMaterial {
  const found = materials.get(colour);
  if (found) return found;
  const made = new MeshLambertMaterial({ color: colour });
  materials.set(colour, made);
  return made;
}

/** A flat cap: a shallow dome and a stubby peak over the brow. */
function FlatCap(): React.JSX.Element {
  return (
    <group>
      {/* Sized against the raccoon's head, which is wide and full of fur,
          not against a human one. */}
      <mesh material={matte(WEAR.wool)} castShadow>
        <sphereGeometry args={[0.18, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={matte(WEAR.woolDark)} position={[0, 0.008, 0.16]} castShadow>
        <boxGeometry args={[0.26, 0.025, 0.14]} />
      </mesh>
    </group>
  );
}

/** Dark shades: one bar, two lenses. */
function DarkShades(): React.JSX.Element {
  return (
    <group>
      <mesh material={matte(WEAR.frame)}>
        <boxGeometry args={[0.21, 0.025, 0.02]} />
      </mesh>
      <mesh material={matte(WEAR.lens)} position={[-0.06, -0.005, 0.012]}>
        <boxGeometry args={[0.08, 0.05, 0.012]} />
      </mesh>
      <mesh material={matte(WEAR.lens)} position={[0.06, -0.005, 0.012]}>
        <boxGeometry args={[0.08, 0.05, 0.012]} />
      </mesh>
    </group>
  );
}

/** A gold chain: a ring round the neck with a flat link hanging off it. */
function GoldChain(): React.JSX.Element {
  return (
    <group>
      <mesh material={matte(WEAR.gold)} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.09, 0.012, 6, 14]} />
      </mesh>
      <mesh material={matte(WEAR.gold)} position={[0, -0.08, 0.02]} castShadow>
        <boxGeometry args={[0.05, 0.05, 0.015]} />
      </mesh>
    </group>
  );
}

/** Rubber gloves: a cuff and a blunt mitt. */
function RubberGloves(): React.JSX.Element {
  return (
    <group>
      <mesh material={matte(WEAR.rubber)} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.1, 8]} />
      </mesh>
      <mesh material={matte(WEAR.rubber)} position={[0, -0.08, 0.01]} castShadow>
        <boxGeometry args={[0.07, 0.09, 0.05]} />
      </mesh>
    </group>
  );
}

/** Headphones: a band over the crown and a cup on each side. */
function Headphones(): React.JSX.Element {
  return (
    <group>
      <mesh material={matte(WEAR.foam)} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.12, 0.015, 6, 16, Math.PI]} />
      </mesh>
      <mesh material={matte(WEAR.foam)} position={[-0.12, -0.04, 0]} castShadow>
        <boxGeometry args={[0.035, 0.07, 0.07]} />
      </mesh>
      <mesh material={matte(WEAR.foam)} position={[0.12, -0.04, 0]} castShadow>
        <boxGeometry args={[0.035, 0.07, 0.07]} />
      </mesh>
    </group>
  );
}

/** An umbrella, furled: a shaft, a cone and a crook. */
function Umbrella(): React.JSX.Element {
  return (
    <group rotation={[0.2, 0, 0.25]}>
      <mesh material={matte(WEAR.frame)} position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
      </mesh>
      <mesh material={matte(WEAR.canvas)} position={[0, 0.34, 0]} castShadow>
        <coneGeometry args={[0.05, 0.26, 8]} />
      </mesh>
      <mesh material={matte(WEAR.felt)} position={[0, -0.2, 0.02]} castShadow>
        <torusGeometry args={[0.03, 0.012, 5, 10, Math.PI]} />
      </mesh>
    </group>
  );
}

/** House slippers: two soft blocks on the floor, toes forward. */
function Slippers(): React.JSX.Element {
  return (
    <group>
      <mesh material={matte(WEAR.felt)} position={[-0.08, 0.035, 0.03]} castShadow>
        <boxGeometry args={[0.1, 0.07, 0.22]} />
      </mesh>
      <mesh material={matte(WEAR.felt)} position={[0.08, 0.035, 0.03]} castShadow>
        <boxGeometry args={[0.1, 0.07, 0.22]} />
      </mesh>
    </group>
  );
}

/** A keepsake nobody has drawn yet: a plain block in the flat's own wood. */
function Unknown(): React.JSX.Element {
  return (
    <mesh material={matte(PROPS.woodPale)} castShadow>
      <boxGeometry args={[0.08, 0.08, 0.08]} />
    </mesh>
  );
}

/**
 * Which model each wearable is.
 *
 * Keyed by shop id, because a wearable is not a second catalogue: the thing
 * the shop sells and the thing on the raccoon are one item. Anything wearable
 * with no model here still appears, as a block, so a new wearable in the
 * catalogue is never silently invisible.
 */
const PIECES: Readonly<Record<string, () => React.JSX.Element>> = {
  'flat-cap': FlatCap,
  'dark-shades': DarkShades,
  'gold-chain': GoldChain,
  'rubber-gloves': RubberGloves,
  'good-headphones': Headphones,
  'rain-umbrella': Umbrella,
  'house-slippers': Slippers,
};

/** Whether anything is drawn for this item at all. */
export function hasWornModel(itemId: string): boolean {
  return itemId in PIECES;
}

interface PieceProps {
  readonly itemId: string;
  readonly slot: WearSlot;
  readonly root: Object3D;
}

/**
 * One worn thing, following its socket.
 *
 * The mount is worked out once — a joint lookup is a tree walk — and then
 * only the follow runs each frame, which is one matrix multiply and a
 * decompose per thing worn.
 */
function WornPiece({ itemId, slot, root }: PieceProps): React.JSX.Element {
  const holder = useRef<Group>(null);
  const socket = SLOT_SOCKET[slot];
  /*
   * Looked up again until a joint answers.
   *
   * The model arrives behind a Suspense boundary, so on the frame this
   * mounts the rig can still be an empty group — and a lookup done once
   * there left the cap hanging at the fallback height for the whole
   * session, which is exactly what it did in the flat. The walk stops as
   * soon as a joint is found.
   */
  const mount = useRef<SocketMount>(mountFor(root, socket));
  const Model = PIECES[itemId] ?? Unknown;
  /*
   * How big the body is drawn here, against the raccoon these offsets were
   * written for. Measured rather than assumed, because a preview stage seats
   * its raccoon a few frames after it mounts and to its own framing. Checked
   * twice a second: it is a tree walk, and the answer only moves when the
   * model is seated or the player changes their build.
   */
  const fit = useRef(1);
  const since = useRef(99);
  const away = useRef(new Vector3());

  useFrame(() => {
    const piece = holder.current;
    if (!piece) return;
    since.current += 1;
    if (since.current >= 30) {
      since.current = 0;
      fit.current = characterFit(root);
      piece.scale.setScalar(fit.current);
      if (mount.current.joint === null) mount.current = mountFor(root, socket);
    }
    const offset = away.current.set(...mount.current.offset).multiplyScalar(fit.current);
    if (mount.current.joint === null) {
      // No joint answered, so it hangs at a measured height instead and does
      // not animate. Still worn, still visible, still obviously bought.
      piece.position.copy(offset);
      return;
    }
    followJoint(
      mount.current.joint,
      root,
      piece,
      [offset.x, offset.y, offset.z],
      mount.current.upright,
    );
  });

  return (
    <group ref={holder} name={`worn-${itemId}`}>
      <Model />
    </group>
  );
}

export interface WornItemsProps {
  /** What is on, by slot. The things store builds this from the worn lines. */
  readonly outfit: Outfit;
  /**
   * The character's own group: the one whose origin is the floor under its
   * feet. Joints are looked up inside it and offsets are measured in its
   * space, so a metre here is a metre in the flat.
   */
  readonly root: Object3D | null;
}

/**
 * Everything the raccoon has on.
 *
 * One slot per thing, in the order `packages/content` lists them, so the
 * wardrobe's summary and what is actually drawn can never disagree.
 */
export function WornItems({ outfit, root }: WornItemsProps): React.JSX.Element | null {
  const on = useMemo(() => worn(outfit), [outfit]);
  if (root === null || on.length === 0) return null;
  return (
    <group name="worn">
      {on.map((entry) => (
        <WornPiece key={entry.slot} itemId={entry.itemId} slot={entry.slot} root={root} />
      ))}
    </group>
  );
}
