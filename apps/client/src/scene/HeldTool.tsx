/**
 * The tool in a raccoon's paws while he plays a chore clip: the broom on
 * the boards while he sweeps, the pan and brush at the dustpan, the cloth
 * and the spray at the counter, the basket at his hips.
 *
 * What is held, in which paw and when, is content (`CLIP_TOOLS`,
 * `PICKED_UP`); this only draws it. Each frame the paws are read off the
 * rig's own bones and the tool is placed in the world from them:
 *
 * - a paw tool sits in that paw, upright and facing the way he faces, so a
 *   mug never tips over in his hand however the wrist is keyed;
 * - a broom lies along the line from the upper paw through the lower one,
 *   carried on to the floor, so the bristles are on the boards whatever the
 *   arms do (a strummed broom keeps to the paws instead);
 * - a basket or a rug hangs between the two paws;
 * - the dustpan lies flat on the floor in front of the left paw.
 *
 * Drawn in world space through a portal, so the body's build scale (girth
 * wider than height) never squashes the tool; it is sized by his height.
 */

import { useMemo, useRef, useState } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry,
  CylinderGeometry,
  type Group,
  type Material,
  MathUtils,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import {
  FLOOR_DIRT,
  PICK_UP_FROM,
  TOOL_LOOK,
  isAuthoredClip,
  toolsAt,
  type HandTool,
  type HeldToolDef,
} from '@roomate/content';
import type { MotionRef } from './motion.ts';
import { BasketShape } from './BasketShape.tsx';
import { SackShape, sackHang, sackSag, type SackHang } from './SackShape.tsx';
import { SockShape } from './SockShape.tsx';

/** What the rig is playing, written by the rig every frame. */
export interface PlayingClip {
  name: string;
  /** Seconds into it, and its length. */
  time: number;
  duration: number;
}

const C = TOOL_LOOK.colours;
const materials = new Map<string, Material>();
function matte(colour: string): Material {
  const found = materials.get(colour);
  if (found) return found;
  const made = new MeshStandardMaterial({ color: colour, roughness: 0.72, metalness: 0 });
  materials.set(colour, made);
  return made;
}

const box = new BoxGeometry(1, 1, 1);
const tube = new CylinderGeometry(1, 1, 1, 14);

interface PieceProps {
  readonly geometry: 'box' | 'tube';
  readonly colour: string;
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turn?: readonly [number, number, number];
}

function Piece({ geometry, colour, at, size, turn = [0, 0, 0] }: PieceProps): React.JSX.Element {
  const shape = geometry === 'box' ? box : tube;
  return (
    <mesh
      geometry={shape}
      material={matte(colour)}
      position={[at[0], at[1], at[2]]}
      scale={[size[0], size[1], size[2]]}
      rotation={[turn[0], turn[1], turn[2]]}
      castShadow
    />
  );
}

/** One tool, in its own frame: see the header for where its origin is. */
function ToolShape({ tool }: { readonly tool: HandTool }): React.JSX.Element {
  const b = TOOL_LOOK.broom;
  switch (tool) {
    case 'broom':
      return (
        <>
          <Piece
            geometry="tube"
            colour={C.handle}
            at={[0, b.bristle + b.handle / 2, 0]}
            size={[b.handleRadius, b.handle, b.handleRadius]}
          />
          <Piece
            geometry="box"
            colour={C.broomHead}
            at={[0, b.bristle + 0.02, 0]}
            size={[b.headWidth, 0.04, b.headDepth]}
          />
          <Piece
            geometry="box"
            colour={C.bristle}
            at={[0, b.bristle / 2, 0]}
            size={[b.headWidth * 0.94, b.bristle, b.headDepth * 0.8]}
          />
        </>
      );
    case 'dustpan': {
      const d = TOOL_LOOK.dustpan;
      return (
        <>
          <Piece
            geometry="box"
            colour={C.dustpan}
            at={[0, 0.006, 0]}
            size={[d.width, 0.008, d.depth]}
          />
          <Piece
            geometry="box"
            colour={C.dustpan}
            at={[0, d.lip / 2, -d.depth / 2]}
            size={[d.width, d.lip, 0.012]}
          />
          <Piece
            geometry="box"
            colour={C.dustpan}
            at={[-d.width / 2, d.lip / 4, 0]}
            size={[0.01, d.lip / 2, d.depth]}
          />
          <Piece
            geometry="box"
            colour={C.dustpan}
            at={[d.width / 2, d.lip / 4, 0]}
            size={[0.01, d.lip / 2, d.depth]}
          />
          <Piece
            geometry="tube"
            colour={C.dustpan}
            at={[0, d.lip * 0.7, -d.depth / 2 - 0.07]}
            size={[0.014, 0.16, 0.014]}
            turn={[Math.PI / 2.4, 0, 0]}
          />
        </>
      );
    }
    case 'brush': {
      const r = TOOL_LOOK.brush;
      return (
        <>
          <Piece geometry="box" colour={C.handle} at={[0, 0, 0]} size={[r.width, 0.03, r.length]} />
          <Piece
            geometry="box"
            colour={C.bristle}
            at={[0, -0.025, 0]}
            size={[r.width * 0.9, 0.03, r.length * 0.9]}
          />
        </>
      );
    }
    case 'cloth':
      return (
        <Piece geometry="box" colour={C.cloth} at={[0, -0.02, 0.03]} size={[0.13, 0.025, 0.11]} />
      );
    case 'spray':
      return (
        <>
          <Piece geometry="tube" colour={C.spray} at={[0, 0.02, 0]} size={[0.035, 0.13, 0.035]} />
          <Piece
            geometry="box"
            colour={C.sprayCap}
            at={[0, 0.11, 0.02]}
            size={[0.03, 0.05, 0.06]}
          />
        </>
      );
    case 'basket':
      return <BasketShape />;
    case 'watering-can':
      return (
        <>
          <Piece geometry="tube" colour={C.can} at={[0, -0.06, 0.04]} size={[0.07, 0.14, 0.07]} />
          <Piece
            geometry="tube"
            colour={C.can}
            at={[0, -0.02, 0.15]}
            size={[0.012, 0.18, 0.012]}
            turn={[Math.PI / 3, 0, 0]}
          />
        </>
      );
    case 'rug': {
      const g = TOOL_LOOK.rug;
      return (
        <>
          <Piece
            geometry="box"
            colour={C.rug}
            at={[0, -g.drop / 2, 0.03]}
            size={[g.width, g.drop, 0.015]}
          />
          <Piece
            geometry="box"
            colour={C.rugStripe}
            at={[0, -g.drop * 0.6, 0.039]}
            size={[g.width, 0.05, 0.004]}
          />
        </>
      );
    }
    case 'pot':
      return (
        <>
          <Piece geometry="tube" colour={C.pot} at={[0, -0.03, 0.05]} size={[0.1, 0.09, 0.1]} />
          <Piece geometry="box" colour={C.pot} at={[0.13, 0.0, 0.05]} size={[0.1, 0.015, 0.025]} />
        </>
      );
    case 'sponge':
      return (
        <Piece geometry="box" colour={C.sponge} at={[0, 0, 0.02]} size={[0.07, 0.035, 0.05]} />
      );
    case 'sock':
      return <SockShape />;
    case 'letters':
      return (
        <>
          <Piece
            geometry="box"
            colour={C.letters}
            at={[0, 0, 0.03]}
            size={[0.16, 0.01, 0.11]}
            turn={[0.3, 0, 0]}
          />
          <Piece
            geometry="box"
            colour={C.cloth}
            at={[0.01, 0.012, 0.03]}
            size={[0.15, 0.006, 0.1]}
            turn={[0.3, 0.2, 0]}
          />
        </>
      );
    case 'log':
      return (
        <>
          {/* Open at today, and a pencil laid down the middle of it. */}
          <Piece
            geometry="box"
            colour={C.log}
            at={[0, 0, 0.05]}
            size={[0.2, 0.012, 0.15]}
            turn={[0.5, 0, 0]}
          />
          <Piece
            geometry="box"
            colour={C.letters}
            at={[0, 0.011, 0.054]}
            size={[0.186, 0.008, 0.138]}
            turn={[0.5, 0, 0]}
          />
          <Piece
            geometry="tube"
            colour={C.pencil}
            at={[0.02, 0.024, 0.05]}
            size={[0.005, 0.12, 0.005]}
            turn={[Math.PI / 2 + 0.5, 0, 0.5]}
          />
        </>
      );
    case 'mug':
      return <Piece geometry="tube" colour={C.mug} at={[0, 0, 0.03]} size={[0.04, 0.09, 0.04]} />;
    case 'bin-bag':
      return <SackShape />;
    case 'plug':
      return <Piece geometry="box" colour={C.plug} at={[0, 0, 0.03]} size={[0.045, 0.035, 0.06]} />;
    case 'remote':
      return (
        <Piece
          geometry="box"
          colour={C.remote}
          at={[0, 0, 0.04]}
          size={[0.04, 0.02, 0.14]}
          turn={[-0.5, 0, 0]}
        />
      );
  }
}

/** The paw's middle, from the hand bone and its first knuckle where the rig has one. */
function palm(hand: Object3D | null, knuckle: Object3D | null, out: Vector3): boolean {
  if (hand === null) return false;
  hand.getWorldPosition(out);
  if (knuckle !== null) {
    const k = knuckle.getWorldPosition(new Vector3());
    out.lerp(k, 0.6);
  }
  return true;
}

interface Bones {
  readonly rHand: Object3D | null;
  readonly rKnuckle: Object3D | null;
  readonly lHand: Object3D | null;
  readonly lKnuckle: Object3D | null;
}

function findBones(root: Object3D): Bones {
  const find = (name: string): Object3D | null => {
    let found: Object3D | null = null;
    root.traverse((o) => {
      if (found === null && o.name.replace(/[^A-Za-z0-9]/g, '').endsWith(name)) found = o;
    });
    return found;
  };
  return {
    rHand: find('mixamorigRightHand'),
    rKnuckle: find('mixamorigRightHandMiddle1'),
    lHand: find('mixamorigLeftHand'),
    lKnuckle: find('mixamorigLeftHandMiddle1'),
  };
}

/** Seconds a thing takes to be there in his paw, or gone from it. */
const COMES_SECONDS = 0.15;
/** The clips he stands and gets about on. */
const OWN_FEET: ReadonlySet<string> = new Set(['idle', 'walk', 'run']);

/** Which tools to draw now, from the clip playing and what he picked up. */
export function toolsNow(
  clip: string,
  share: number,
  pickedUp: HandTool | null,
  inHand: HandTool | null = null,
): readonly HeldToolDef[] {
  if (!isAuthoredClip(clip)) {
    /* Standing or walking, with what he took along still in his paw. */
    return inHand !== null && OWN_FEET.has(clip) ? [{ tool: inHand, grip: { kind: 'right' } }] : [];
  }
  const listed = toolsAt(clip, share);
  /* Both paws up in front of him, and it is the log he has them on, not a phone. */
  if (clip === 'phone-type' && pickedUp === 'log') {
    return [...listed, { tool: 'log', grip: { kind: 'between' } }];
  }
  if (clip === 'pick-up' && pickedUp !== null && share >= PICK_UP_FROM) {
    return [...listed, { tool: pickedUp, grip: { kind: 'right' } }];
  }
  return listed;
}

const UP = new Vector3(0, 1, 0);
const ACROSS = new Vector3(1, 0, 0);
const ALONG = new Vector3(0, 0, 1);
const ahead = new Vector3();
const upper = new Vector3();
const lower = new Vector3();
const axis = new Vector3();
const yaw = new Quaternion();
const tilt = new Quaternion();
const floorAt = new Vector3();
const feetAt = new Vector3();
const side = new Vector3();
const reach = new Vector3();

export interface HeldToolsProps {
  /** The rig's own model, its bones inside. */
  readonly rig: Object3D | null;
  /** The group whose world origin is the floor under his feet. */
  readonly feet: { readonly current: Object3D | null };
  readonly motion: MotionRef;
  readonly playing: { readonly current: PlayingClip };
}

/** The tools a clip puts in his paws, mounted while in use. */
export function HeldTools({
  rig,
  feet,
  motion,
  playing,
}: HeldToolsProps): React.JSX.Element | null {
  const scene = useThree((s) => s.scene);
  const bones = useMemo(() => (rig === null ? null : findBones(rig)), [rig]);
  const groups = useRef(new Map<HandTool, Group>());
  /** Every tool out just now, how it is held, and how much of it is there: it comes and goes, never pops. */
  const out = useRef(new Map<HandTool, { def: HeldToolDef; there: number }>());
  /* Only the tools in use are mounted: one re-render as a chore starts or ends. */
  const [mounted, setMounted] = useState<readonly HandTool[]>([]);
  const right = useRef(new Vector3());
  const left = useRef(new Vector3());
  const sack = useRef<SackHang>({ lean: 0, weightAt: null });

  useFrame((_, delta) => {
    const shown = new Set<HandTool>();
    const base = feet.current;
    if (bones !== null && base !== null) {
      const now = playing.current;
      const share = now.duration > 0 ? (now.time % now.duration) / now.duration : 0;
      const held = toolsNow(
        now.name,
        share,
        motion.current.held ?? null,
        motion.current.inHand ?? null,
      );
      const hasR = palm(bones.rHand, bones.rKnuckle, right.current);
      const hasL = palm(bones.lHand, bones.lKnuckle, left.current);
      const floorY = base.getWorldPosition(floorAt).y;
      const size = base.getWorldScale(axis).y;
      const facing = motion.current.facing;
      yaw.setFromAxisAngle(UP, facing);
      for (const def of held) {
        const one = out.current.get(def.tool);
        out.current.set(def.tool, {
          def,
          there: Math.min(1, (one?.there ?? 0) + delta / COMES_SECONDS),
        });
      }
      for (const [tool, one] of out.current) {
        if (held.some((def) => def.tool === tool)) continue;
        one.there -= delta / COMES_SECONDS;
        if (one.there <= 0) out.current.delete(tool);
      }
      for (const { def, there } of out.current.values()) {
        /* Counted before it exists, so a tool not yet mounted gets mounted. */
        shown.add(def.tool);
        const group = groups.current.get(def.tool);
        if (group === undefined) continue;
        group.scale.setScalar(size * Math.max(0.01, MathUtils.smoothstep(there, 0, 1)));
        const grip = def.grip;
        if (grip.kind === 'line' && hasR && hasL) {
          upper.copy(grip.upper === 'left' ? left.current : right.current);
          lower.copy(grip.upper === 'left' ? right.current : left.current);
          axis.subVectors(upper, lower).normalize();
          if (grip.floor) {
            /*
             * The head rests on the boards a broom's reach ahead of his feet,
             * swung side to side with his lower paw; the handle runs from it
             * up through his paws. Led by the paws alone, a handle held level
             * met the floor metres away.
             */
            ahead.set(Math.sin(facing), 0, Math.cos(facing));
            side.set(ahead.z, 0, -ahead.x);
            base.getWorldPosition(feetAt);
            const swing = Math.max(
              -FLOOR_DIRT.broomSwingM,
              Math.min(FLOOR_DIRT.broomSwingM, side.dot(reach.subVectors(lower, feetAt)) / size),
            );
            group.position
              .copy(feetAt)
              .addScaledVector(ahead, FLOOR_DIRT.broomAheadM * size)
              .addScaledVector(side, swing * size);
            group.position.y = floorY;
            axis.copy(upper).add(lower).multiplyScalar(0.5).sub(group.position).normalize();
          } else {
            group.position.copy(lower).addScaledVector(axis, -0.35 * size);
          }
          tilt.setFromUnitVectors(UP, axis);
          group.quaternion.copy(tilt).multiply(yaw);
        } else if (grip.kind === 'between' && hasR && hasL) {
          group.position.copy(right.current).add(left.current).multiplyScalar(0.5);
          group.quaternion.copy(yaw);
        } else if (grip.kind === 'right' || grip.kind === 'left') {
          const paw = grip.kind === 'right' ? right.current : left.current;
          if (!(grip.kind === 'right' ? hasR : hasL)) continue;
          group.position.copy(paw);
          if (def.tool === 'dustpan') {
            ahead.set(Math.sin(facing), 0, Math.cos(facing));
            group.position.addScaledVector(ahead, 0.08 * size);
            group.position.y = floorY;
          }
          group.quaternion.copy(yaw);
          if (def.tool === 'bin-bag') {
            ahead.set(Math.sin(facing), 0, Math.cos(facing));
            base.getWorldPosition(feetAt);
            const pawAhead = ahead.dot(reach.subVectors(paw, feetAt)) / size;
            tilt.setFromAxisAngle(ACROSS, sackHang(sack.current, pawAhead, delta).lean);
            group.quaternion.multiply(tilt);
            /* Out to his right, off his leg. */
            tilt.setFromAxisAngle(ALONG, -TOOL_LOOK.sack.outBy);
            group.quaternion.multiply(tilt);
            side.set(ahead.z, 0, -ahead.x);
            group.position.addScaledVector(side, -TOOL_LOOK.sack.outM * size);
            group.scale.y *= sackSag((paw.y - floorY) / size);
          }
        }
      }
      if (!out.current.has('bin-bag')) sack.current.weightAt = null;
    }
    for (const [tool, group] of groups.current) group.visible = shown.has(tool);
    const missing = [...shown].some((tool) => !mounted.includes(tool));
    if (missing) setMounted([...new Set([...mounted, ...shown])]);
    else if (shown.size === 0 && mounted.length > 0) setMounted([]);
  });

  if (mounted.length === 0) return null;
  return createPortal(
    <>
      {mounted.map((tool) => (
        <group
          key={tool}
          visible={false}
          ref={(g) => {
            if (g === null) groups.current.delete(tool);
            else groups.current.set(tool, g);
          }}
        >
          <ToolShape tool={tool} />
        </group>
      ))}
    </>,
    scene,
  );
}
