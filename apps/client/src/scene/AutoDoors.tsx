/**
 * The doors that open by themselves (`AUTO_DOOR`).
 *
 * Every doorway in a full-height wall the view builds gets an oak leaf, or a
 * pair, that swings away from whoever walks up, stands open while anyone is
 * within reach and closes behind them, eased at both ends and with a soft
 * sound. It writes straight to the hinge transforms each frame and keeps no
 * React state, like `PropAnimator`.
 *
 * Who counts: the player (`focusRef`) and every roommate the household AI
 * moves (`agents`). The leaf never blocks the sim: the doorway stays open in
 * the obstacle grid, so a door is feel, never a gate.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshStandardMaterial, type Group, type Object3D } from 'three';
import { AUTO_DOOR, CUT_SECTION, type InteriorObjectDef, type WallDef } from '@roomate/content';
import { playSound } from '../audio/index.ts';
import { useGameStore } from '../game/store.ts';
import { doorOpen, setApproachOpen } from '../game/doorSwing.ts';
import { perfStats } from '../perf/stats.ts';
import { doorObjectAngle, doorways, easeSwing, sideOf, type Doorway } from './autoDoors.ts';
import { fadeNearCamera } from './camera/wallFade.ts';

const DEG = Math.PI / 180;

interface Swing {
  /** Linear progress, 0 shut to 1 open; the leaf shows it eased. */
  open: number;
  /** Seconds it still stands open after the last person left. */
  hold: number;
  /** The side it swings to, fixed from the moment it starts to open. */
  side: 1 | -1;
}

interface AutoDoorsProps {
  readonly walls: readonly WallDef[];
  /** The walls the cutaway has lowered: their leaves are drawn lowered too. */
  readonly cut: ReadonlySet<string>;
  readonly objects: readonly InteriorObjectDef[];
  readonly doorHead: number;
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

/** The node a door object's leaf hangs on, as the prop registry names it. */
const DOOR_NODE = 'door';

/** Moves one swing a frame on: who is in reach opens it, nobody closes it. */
function advance(
  swing: Swing,
  x: number,
  z: number,
  people: readonly (readonly [number, number])[],
  step: number,
): readonly [number, number] | null {
  let nearest: readonly [number, number] | null = null;
  let best: number = AUTO_DOOR.reach;
  for (const person of people) {
    const d = Math.hypot(person[0] - x, person[1] - z);
    if (d < best) {
      best = d;
      nearest = person;
    }
  }
  if (nearest !== null) {
    swing.hold = AUTO_DOOR.holdSeconds;
    swing.open = Math.min(1, swing.open + step / AUTO_DOOR.openSeconds);
  } else if (swing.hold > 0) {
    swing.hold -= step;
  } else if (swing.open > 0) {
    swing.open = Math.max(0, swing.open - step / AUTO_DOOR.closeSeconds);
  }
  return nearest;
}

export function AutoDoors({
  walls,
  cut,
  objects,
  doorHead,
  focusRef,
}: AutoDoorsProps): React.JSX.Element {
  const list = useMemo(() => doorways(walls, objects, cut), [walls, objects, cut]);
  const front = useMemo(() => objects.filter((o) => o.kind === 'door'), [objects]);
  const scene = useThree((state) => state.scene);
  const hinges = useRef(new Map<string, Group[]>());
  const swings = useRef(new Map<string, Swing>());
  const leafOf = useRef(new Map<string, Object3D>());

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1);
    const [px, , pz] = focusRef.current;
    const people: (readonly [number, number])[] = [[px, pz]];
    for (const agent of useGameStore.getState().agents) people.push([agent.x, agent.z]);

    let open = 0;
    for (const door of list) {
      const swing = swings.current.get(door.id) ?? { open: 0, hold: 0, side: 1 };
      const wasShut = swing.open <= 0;
      const nearest = advance(swing, door.x, door.z, people, step);
      if (wasShut && nearest !== null) swing.side = sideOf(door, nearest[0], nearest[1]);
      cue(wasShut, swing, door.x, door.z, px, pz);
      swings.current.set(door.id, swing);
      if (swing.open > 0) open += 1;

      const leaves = hinges.current.get(door.id);
      if (leaves === undefined) continue;
      const angle = easeSwing(swing.open) * AUTO_DOOR.swing * DEG * swing.side;
      leaves.forEach((hinge, index) => {
        hinge.rotation.y = index === 0 ? angle : -angle;
      });
    }

    /* The doors the data already has (a flat's front door) open on approach too. */
    for (const object of front) {
      const swing = swings.current.get(object.id) ?? { open: 0, hold: 0, side: 1 };
      /* Somebody using it by its verb: `PropAnimator` has the leaf, and this
         follows it, so it closes from where the verb left it. */
      const used = doorOpen(object.id);
      if (used > 0) {
        swing.open = used;
        swings.current.set(object.id, swing);
        continue;
      }
      const wasShut = swing.open <= 0;
      advance(swing, object.x, object.z, people, step);
      cue(wasShut, swing, object.x, object.z, px, pz);
      swings.current.set(object.id, swing);
      setApproachOpen(object.id, swing.open);
      if (swing.open > 0) open += 1;
      /* Looked up once and kept while it is still in the scene: a walk of the whole tree is not a per-frame cost. */
      let leaf = leafOf.current.get(object.id);
      if (leaf === undefined || leaf.parent === null) {
        leaf = scene.getObjectByName(object.id)?.getObjectByName(DOOR_NODE);
        if (leaf !== undefined) leafOf.current.set(object.id, leaf);
      }
      if (leaf !== undefined) leaf.rotation.y = doorObjectAngle(object, swing.open);
    }

    perfStats.doorsHung = list.length + front.length;
    perfStats.doorsOpen = open;
  });

  return (
    <group name="auto-doors">
      {list.map((door) => (
        <DoorLeaves
          key={`${door.id}${door.cut ? ':cut' : ''}`}
          door={door}
          height={door.cut ? CUT_SECTION.height : doorHead}
          onHinges={(groups) => {
            if (groups.length === 0) hinges.current.delete(door.id);
            else hinges.current.set(door.id, groups);
          }}
        />
      ))}
    </group>
  );
}

/** The soft sound as a door starts to open and as it settles shut. */
function cue(wasShut: boolean, swing: Swing, x: number, z: number, px: number, pz: number): void {
  if (wasShut && swing.open > 0) sound('doorOpen', x, z, px, pz);
  else if (!wasShut && swing.open === 0) sound('doorClose', x, z, px, pz);
}

function sound(id: 'doorOpen' | 'doorClose', x: number, z: number, px: number, pz: number): void {
  const far = Math.hypot(px - x, pz - z);
  if (far > AUTO_DOOR.hearWithin) return;
  playSound(id, { gain: AUTO_DOOR.gain * (1 - far / AUTO_DOOR.hearWithin) });
}

/**
 * The leaves' three materials, made once and shared by every door. A leaf
 * is part of the wall it hangs in, so it fades near the low indoor camera
 * the same way the wall does (`camera/wallFade.ts`).
 */
let leafMaterials: {
  readonly leaf: MeshStandardMaterial;
  readonly pull: MeshStandardMaterial;
  readonly edge: MeshStandardMaterial;
} | null = null;

function doorMaterials(): NonNullable<typeof leafMaterials> {
  if (leafMaterials !== null) return leafMaterials;
  const { colours } = AUTO_DOOR;
  const made = {
    leaf: new MeshStandardMaterial({ color: colours.leaf, roughness: 0.55 }),
    pull: new MeshStandardMaterial({ color: colours.pull, roughness: 0.35, metalness: 0.6 }),
    edge: new MeshStandardMaterial({ color: colours.edge, roughness: 0.6 }),
  };
  for (const material of Object.values(made)) fadeNearCamera(material);
  leafMaterials = made;
  return made;
}

interface DoorLeavesProps {
  readonly door: Doorway;
  readonly height: number;
  readonly onHinges: (groups: Group[]) => void;
}

/** One doorway's leaf or pair, each on a hinge group at its jamb. */
function DoorLeaves({ door, height, onHinges }: DoorLeavesProps): React.JSX.Element {
  const groups = useRef<(Group | null)[]>([]);
  const { gap, thickness } = AUTO_DOOR;
  const materials = doorMaterials();
  const span = door.width / door.leaves - gap * (door.leaves === 2 ? 1.5 : 2);
  const tall = height - gap * 2;
  const register = (index: number) => (group: Group | null) => {
    groups.current[index] = group;
    const live = groups.current.filter((g): g is Group => g !== null);
    onHinges(live.length === door.leaves ? live : []);
  };
  const jambs = door.leaves === 2 ? [-1, 1] : [-1];
  return (
    <group position={[door.x, 0, door.z]} rotation={[0, door.angle, 0]}>
      {jambs.map((end, index) => {
        /* The left leaf hangs from the start jamb and reaches +x; the right one mirrors it. */
        const reach = -end;
        return (
          <group key={end} ref={register(index)} position={[end * (door.width / 2 - gap), gap, 0]}>
            <mesh
              position={[(reach * span) / 2, tall / 2, 0]}
              material={materials.leaf}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[span, tall, thickness]} />
            </mesh>
            {/* A slim black pull on both faces, at hand height by the free edge; a cut leaf has none.
                It casts nothing: two centimetres of handle was a draw call a door in the shadow map. */}
            {!door.cut && (
              <mesh
                position={[reach * (span - 0.09), Math.min(1.0, tall * 0.62), 0]}
                material={materials.pull}
              >
                <boxGeometry args={[0.022, Math.min(0.34, tall * 0.4), thickness + 0.05]} />
              </mesh>
            )}
            {/* The edge band the eye reads as a solid door rather than a board. */}
            <mesh position={[reach * (span - 0.004), tall / 2, 0]} material={materials.edge}>
              <boxGeometry args={[0.008, tall, thickness + 0.002]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
