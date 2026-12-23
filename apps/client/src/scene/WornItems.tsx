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
 * Clothing is the other half of this file and lives next door in
 * `garmentShapes.ts`, matched to `docs/refs/props/sheet-11-wearables.png`.
 * Both halves obey the same budget rule: the primitives of a thing are
 * merged by colour before anything is mounted, so a cap, a jumper or a pair
 * of jeans is one batch — or two when it has a trim in a second colour —
 * rather than one per box. Nothing worn carries a print of any kind.
 *
 * Each piece hangs off a socket rather than a bone: `wearSockets.ts` turns
 * the slot's socket name into a joint and copies that joint's position and
 * rotation each frame, so a cap rides the head through the walk clip without
 * inheriting the skeleton's scale.
 */

import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type Object3D,
} from 'three';
import {
  GARMENT_FIT,
  PROPS,
  fabricFor,
  fitsWearer,
  SLOT_SOCKET,
  garmentFor,
  isReleasedSkinned,
  isSkinnedGarment,
  showsOn,
  slotFor,
  workKitFor,
  worn,
  type CharacterId,
  type Outfit,
  type WearSlot,
} from '@roomate/content';
import {
  backFit,
  characterFit,
  followFit,
  followJoint,
  headFit,
  mountFor,
  type BackFit,
  type HeadFit,
  type SocketMount,
} from './wearSockets.ts';
import { garmentGeometry } from './garmentShapes.ts';
import { fuseGeometry } from './mergeParts.ts';
import { matte } from './wornMaterials.ts';
import { fabric } from './fabric.ts';
import { KitPiece } from './WornKit.tsx';
import { LiftedGarment, liftedModel } from './LiftedGarment.tsx';
import { SkinnedGarment } from './SkinnedGarment.tsx';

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

/**
 * The accessories, as geometry.
 *
 * Each is a pile of primitives merged by colour, built once at module scope.
 * A chain is one batch, a pair of slippers is one, headphones are one: before
 * they were merged each box and torus cost a draw call of its own.
 */
const SHAPE = {
  /* A flat cap: a shallow dome and a stubby peak over the brow. Sized
     against the raccoon's head, which is wide and full of fur. */
  capCrown: (): BufferGeometry => new SphereGeometry(0.18, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  capPeak: (): BufferGeometry => {
    const peak = new BoxGeometry(0.26, 0.025, 0.14);
    peak.translate(0, 0.008, 0.16);
    return peak;
  },
  /* Dark shades: one bar and two lenses. */
  shadeFrame: (): BufferGeometry => new BoxGeometry(0.21, 0.025, 0.02),
  shadeLenses: (): BufferGeometry => {
    const left = new BoxGeometry(0.08, 0.05, 0.012);
    left.translate(-0.06, -0.005, 0.012);
    const right = new BoxGeometry(0.08, 0.05, 0.012);
    right.translate(0.06, -0.005, 0.012);
    return fuseGeometry([left, right]);
  },
  /* A gold chain: a ring round the neck with a flat link hanging off it. */
  chain: (): BufferGeometry => {
    const loop = new TorusGeometry(0.09, 0.012, 6, 14);
    loop.rotateX(Math.PI / 2);
    const link = new BoxGeometry(0.05, 0.05, 0.015);
    link.translate(0, -0.08, 0.02);
    return fuseGeometry([loop, link]);
  },
  /* Rubber gloves: a cuff and a blunt mitt. */
  glove: (): BufferGeometry => {
    const cuff = new CylinderGeometry(0.05, 0.045, 0.1, 8);
    const mitt = new BoxGeometry(0.07, 0.09, 0.05);
    mitt.translate(0, -0.08, 0.01);
    return fuseGeometry([cuff, mitt]);
  },
  /* Headphones: a band over the crown and a cup on each side. */
  headphones: (): BufferGeometry => {
    const band = new TorusGeometry(0.12, 0.015, 6, 16, Math.PI);
    const left = new BoxGeometry(0.035, 0.07, 0.07);
    left.translate(-0.12, -0.04, 0);
    const right = new BoxGeometry(0.035, 0.07, 0.07);
    right.translate(0.12, -0.04, 0);
    return fuseGeometry([band, left, right]);
  },
  /* An umbrella, furled: a shaft, a cone and a crook. */
  umbrellaShaft: (): BufferGeometry => {
    const shaft = new CylinderGeometry(0.012, 0.012, 0.6, 6);
    shaft.translate(0, 0.1, 0);
    const crook = new TorusGeometry(0.03, 0.012, 5, 10, Math.PI);
    crook.translate(0, -0.2, 0.02);
    return fuseGeometry([shaft, crook]);
  },
  umbrellaCanopy: (): BufferGeometry => {
    const canopy = new ConeGeometry(0.05, 0.26, 8);
    canopy.translate(0, 0.34, 0);
    return canopy;
  },
  /* House slippers: two soft blocks on the floor, toes forward. */
  slippers: (): BufferGeometry => {
    const left = new BoxGeometry(0.1, 0.07, 0.22);
    left.translate(-0.08, 0.035, 0.03);
    const right = new BoxGeometry(0.1, 0.07, 0.22);
    right.translate(0.08, 0.035, 0.03);
    return fuseGeometry([left, right]);
  },
  /* A keepsake nobody has drawn yet: a plain block in the flat's own wood. */
  unknown: (): BufferGeometry => new BoxGeometry(0.08, 0.08, 0.08),
} as const;

/** Each shape built on first use, then shared by every raccoon wearing it. */
const geometries = new Map<keyof typeof SHAPE, BufferGeometry>();
function shape(name: keyof typeof SHAPE): BufferGeometry {
  const found = geometries.get(name);
  if (found) return found;
  const made = SHAPE[name]();
  geometries.set(name, made);
  return made;
}

/**
 * One batch: a merged shape in a shared colour.
 *
 * `shadow` is off by default, and that is a draw call rather than a detail.
 * The flat renders a shadow map, so every mesh that casts is drawn twice;
 * and a pair of shades, a chain or a cuff casts its shadow inside the
 * raccoon's own, where nothing can see it. Only the things that change the
 * silhouette — a coat, a pair of trousers, a held umbrella — pay for one.
 */
function Part({
  name,
  colour,
  shadow = false,
}: {
  readonly name: keyof typeof SHAPE;
  readonly colour: string;
  readonly shadow?: boolean;
}): React.JSX.Element {
  return <mesh geometry={shape(name)} material={matte(colour)} castShadow={shadow} />;
}

function FlatCap(): React.JSX.Element {
  return (
    <group>
      <Part name="capCrown" colour={WEAR.wool} />
      <Part name="capPeak" colour={WEAR.woolDark} />
    </group>
  );
}

function DarkShades(): React.JSX.Element {
  return (
    <group>
      <Part name="shadeFrame" colour={WEAR.frame} />
      <Part name="shadeLenses" colour={WEAR.lens} />
    </group>
  );
}

function GoldChain(): React.JSX.Element {
  return <Part name="chain" colour={WEAR.gold} />;
}

function RubberGloves(): React.JSX.Element {
  return <Part name="glove" colour={WEAR.rubber} />;
}

function Headphones(): React.JSX.Element {
  return <Part name="headphones" colour={WEAR.foam} />;
}

function Umbrella(): React.JSX.Element {
  return (
    <group rotation={[0.2, 0, 0.25]}>
      <Part name="umbrellaShaft" colour={WEAR.frame} shadow />
      <Part name="umbrellaCanopy" colour={WEAR.canvas} shadow />
    </group>
  );
}

function Slippers(): React.JSX.Element {
  return <Part name="slippers" colour={WEAR.felt} />;
}

function Unknown(): React.JSX.Element {
  return <Part name="unknown" colour={PROPS.woodPale} />;
}

/** The slots whose garments change the shape on the floor. */
const CASTS_SHADOW: ReadonlySet<WearSlot> = new Set<WearSlot>(['body', 'outer', 'legs', 'back']);

/**
 * A garment off the wearables sheet, on the raccoon.
 *
 * One mesh for the cut in its own colour, and a second only when the garment
 * has a trim in another — a cuff, a turn-up, a reflective band. The geometry
 * is shared by every raccoon in that cut and the material by everything in
 * that colour, so two flatmates in the same jumper are one batch.
 */
function Garment({ itemId }: { readonly itemId: string }): React.JSX.Element {
  const garment = garmentFor(itemId);
  if (garment === undefined) return <Unknown />;
  const built = garmentGeometry(garment.cut);
  /*
   * A coat, a pair of trousers and a pack on the back change the shape on
   * the floor, so they cast; a cap and a scarf do not, and in a shadowed
   * scene each mesh that casts is drawn a second time. See `Part`.
   */
  const shadow = CASTS_SHADOW.has(garment.slot);
  const cloth = fabricFor(itemId, garment.cut);
  return (
    <group>
      <mesh geometry={built.main} material={fabric(garment.colour, cloth)} castShadow={shadow} />
      {built.trim === null ? null : (
        <mesh geometry={built.trim} material={fabric(garment.trim, cloth)} castShadow={shadow} />
      )}
    </group>
  );
}

/**
 * Which model each wearable is.
 *
 * Keyed by shop id, because a wearable is not a second catalogue: the thing
 * the shop sells and the thing on the raccoon are one item. Anything wearable
 * with no model here falls through to `garmentShapes.ts`, and anything with
 * no cut either still appears as a block, so a new wearable in the catalogue
 * is never silently invisible.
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
  return itemId in PIECES || garmentFor(itemId) !== undefined;
}

/**
 * Whether this item actually appears on a raccoon: it has a model, and its
 * slot is drawn (a top or trousers only as skinned cloth or issued kit).
 * What the shop may sell (15 December: only what is drawn).
 */
export function isDrawnWear(itemId: string): boolean {
  const slot = slotFor(itemId);
  if (slot === undefined || !hasWornModel(itemId)) return false;
  return !UNDRAWN.has(slot) || workKitFor(itemId) !== undefined || isReleasedSkinned(itemId);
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
  const Piece = PIECES[itemId];
  /*
   * How big the body is drawn here, against the raccoon these offsets were
   * written for. Measured rather than assumed, because a preview stage seats
   * its raccoon a few frames after it mounts and to its own framing. Checked
   * twice a second: it is a tree walk, and the answer only moves when the
   * model is seated or the player changes their build.
   */
  const fit = useRef(1);
  /* Head and face things sit on this raccoon's own measured head, not a fixed lift. */
  const head = useRef<HeadFit | null>(null);
  /* And a bag sits on his own measured back, for the same reason. */
  const back = useRef<BackFit | null>(null);
  const onHead = socket === 'head-top' || socket === 'eyes';
  const onBack = socket === 'back';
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
      const joint = mount.current.joint;
      head.current = onHead && joint !== null ? headFit(root, joint) : null;
      back.current = onBack && joint !== null ? backFit(root, joint) : null;
      if (head.current !== null) piece.scale.setScalar(head.current.scale);
      if (back.current !== null) piece.scale.setScalar(back.current.scale);
    }
    /* The joint's own measurement, when one could be taken: a head for a cap
       or a pair of shades, a back for a bag. */
    const fitted: HeadFit | BackFit | null = head.current ?? back.current;
    const measured =
      head.current !== null
        ? socket === 'eyes'
          ? head.current.eyes
          : head.current.top
        : (back.current?.offset ?? null);
    const offset =
      measured === null
        ? away.current.set(...mount.current.offset).multiplyScalar(fit.current)
        : away.current.set(...measured);
    /* A cut hat is drawn sunk onto its pivot; on a measured crown it rides that sink back up. */
    if (
      measured !== null &&
      socket === 'head-top' &&
      Piece === undefined &&
      head.current !== null
    ) {
      offset.y += GARMENT_FIT.hat.sink * head.current.scale;
    }
    if (mount.current.joint === null) {
      // No joint answered, so it hangs at a measured height instead and does
      // not animate. Still worn, still visible, still obviously bought.
      piece.position.copy(offset);
      return;
    }
    if (fitted !== null) {
      followFit(mount.current.joint, root, piece, fitted, offset);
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
      {Piece === undefined ? <Garment itemId={itemId} /> : <Piece />}
    </group>
  );
}

/**
 * One worn thing, on whatever carries it: a hat on the head like any cap,
 * a tabard or a belt on the measured body, and a boot on each foot.
 */
function Worn({
  itemId,
  slot,
  root,
  characterId,
}: PieceProps & { readonly characterId: CharacterId }): React.JSX.Element {
  /* A garment lifted off the cast (`WORN_MODELS`) is real cloth and comes before any cut in code. */
  const lifted = liftedModel(itemId);
  if (lifted !== undefined) {
    return (
      <Suspense fallback={null}>
        <LiftedGarment itemId={itemId} model={lifted} root={root} characterId={characterId} />
      </Suspense>
    );
  }
  if (isSkinnedGarment(itemId)) return <SkinnedGarment itemId={itemId} root={root} />;
  const kit = workKitFor(itemId);
  if (kit === undefined || kit.rides === 'head') {
    return <WornPiece itemId={itemId} slot={slot} root={root} />;
  }
  if (kit.rides === 'feet') {
    return (
      <>
        <KitPiece itemId={itemId} part="foot-left" root={root} />
        <KitPiece itemId={itemId} part="foot-right" root={root} />
      </>
    );
  }
  return <KitPiece itemId={itemId} part={kit.rides === 'waist' ? 'waist' : 'trunk'} root={root} />;
}

/**
 * Slots that are not drawn on the raccoon. A rigid shell round a body is
 * not a garment: on most of the cast it read as a pack on the back, not a
 * top. Tops and trousers stay in the data and off the raccoon until they
 * are made as skinned clothing.
 *
 * Issued work kit is the exception (`WornKit.tsx`): a tabard is two flat
 * panels and a belt is a band, each stretched to the body it is on, so they
 * are drawn in these slots where a jumper is not.
 */
const UNDRAWN: ReadonlySet<WearSlot> = new Set<WearSlot>(['body', 'outer', 'legs']);

/**
 * What is drawn of an outfit on this raccoon: nothing the model cannot show.
 * Shades on a raccoon with his own sit on his forehead, so they stay off him
 * whether they came from the creator, the shop or another player's profile.
 */
export function drawnWear(
  outfit: Outfit,
  characterId: CharacterId,
): readonly { readonly slot: WearSlot; readonly itemId: string }[] {
  return worn(outfit).filter(
    (entry) =>
      fitsWearer(entry.itemId, characterId) &&
      (!UNDRAWN.has(entry.slot) ||
        workKitFor(entry.itemId) !== undefined ||
        liftedModel(entry.itemId) !== undefined ||
        isSkinnedGarment(entry.itemId)) &&
      showsOn(characterId, entry.slot),
  );
}

export interface WornItemsProps {
  /** What is on, by slot. The things store builds this from the worn lines. */
  readonly outfit: Outfit;
  /** Who is wearing it: some raccoons have eyewear of their own. */
  readonly characterId: CharacterId;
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
export function WornItems({ outfit, characterId, root }: WornItemsProps): React.JSX.Element | null {
  const on = useMemo(() => drawnWear(outfit, characterId), [outfit, characterId]);
  if (root === null || on.length === 0) return null;
  return (
    <group name="worn">
      {on.map((entry) => (
        <Worn
          key={entry.slot}
          itemId={entry.itemId}
          slot={entry.slot}
          root={root}
          characterId={characterId}
        />
      ))}
    </group>
  );
}
