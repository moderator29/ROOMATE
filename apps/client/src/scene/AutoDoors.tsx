/**
 * The doors that open by themselves (`AUTO_DOOR`).
 *
 * Every doorway in a full-height wall the view builds gets an oak leaf, or a
 * pair, that swings away from whoever walks up, stands open while anyone is
 * within reach and closes behind them, eased at both ends and with a soft
 * sound. It writes straight to the hinge transforms each frame and keeps no
 * React state, like `PropAnimator`.
 *
 * Who counts: everybody drawn (`bodiesHere`) and whoever the camera follows.
 * A leaf is wide open before a body can touch it (`openAtLeast`) and is
 * never drawn through one (`clearAngle`). The lens counts at a doorway it is
 * nearly in: a door does not shut between it and him.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry,
  type BufferGeometry,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  type Group,
  type Object3D,
} from 'three';
import { AUTO_DOOR, CUT_SECTION, type InteriorObjectDef, type WallDef } from '@roomate/content';
import { playSound } from '../audio/index.ts';
import { throwsShadow } from './sunBody.ts';
import { doorAnswered, doorOpen, setApproachOpen } from '../game/doorSwing.ts';
import { perfStats } from '../perf/stats.ts';
import { useProfile } from '../state/profile.ts';
import {
  doorObjectAngle,
  doorways,
  easeSwing,
  holdsForLens,
  inwardReach,
  inwardSide,
  knockedAt,
  leafAt,
  objectLeaf,
  opensOnApproach,
  waitsForAnswer,
  solidToTheLens,
  sideOf,
  swingOf,
  advance,
  type Doorway,
  type Swing,
} from './autoDoors.ts';
import { bodiesHere } from './bodiesHere.ts';
import { LEVER_HEIGHT_M, leverGeometry } from './props/doorLever.ts';
import { clearAngle, type FloorSpot } from './leafClear.ts';
import { dropLeaf, hangLeaf, setLeaf } from './camera/doorLeaves.ts';
import { lensStands } from './cameraView.ts';

/** Who a door that is being knocked at opens for. */
const NOBODY: readonly FloorSpot[] = [];

const leafId = (door: string, index: number): string => `${door}#${String(index)}`;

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

export function AutoDoors({
  walls,
  cut,
  objects,
  doorHead,
  focusRef,
}: AutoDoorsProps): React.JSX.Element {
  const list = useMemo(() => doorways(walls, objects, cut), [walls, objects, cut]);
  const who = useProfile((state) => state.characterId);
  const front = useMemo(
    () =>
      objects
        .filter((object) => opensOnApproach(object, who) || waitsForAnswer(object, who))
        .map((object) => ({ object, asks: waitsForAnswer(object, who) })),
    [objects, who],
  );
  const scene = useThree((state) => state.scene);
  const hinges = useRef(new Map<string, Group[]>());
  const swings = useRef(new Map<string, Swing>());
  const leafOf = useRef(new Map<string, Object3D>());
  const drawn = useRef<Record<Piece, InstancedMesh | null>>({ leaf: null, pull: null, edge: null });
  const most = list.reduce((sum, door) => sum + door.leaves, 0);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1);
    const [px, , pz] = focusRef.current;
    const bodies = [...bodiesHere()];
    const people: FloorSpot[] = [{ x: px, z: pz }, ...bodies.filter((body) => !body.resting)];

    let open = 0;
    for (const door of list) {
      const swing = swings.current.get(door.id) ?? { open: 0, hold: 0, side: 1 };
      const wasShut = swing.open <= 0;
      const held = lensStands.live ? holdsForLens(door, swing, lensStands, { x: px, z: pz }) : null;
      const nearest = advance(
        swing,
        door.x,
        door.z,
        knockedAt(door, bodies) ? NOBODY : held === null ? people : [...people, held],
        step,
        AUTO_DOOR,
      );
      if (wasShut && nearest !== null) swing.side = sideOf(door, nearest.x, nearest.z);
      cue(wasShut, swing, door.x, door.z, px, pz);
      swings.current.set(door.id, swing);
      if (swing.open > 0) open += 1;

      const leaves = hinges.current.get(door.id);
      if (leaves === undefined) continue;
      leaves.forEach((hinge, index) => {
        const side = index === 0 ? swing.side : flip(swing.side);
        const leaf = leafAt(door, index);
        const want = easeSwing(swing.open) * swingOf(door, index, side);
        const angle = side * clearAngle(leaf, side, want, bodies);
        hinge.rotation.y = angle;
        setLeaf(
          hangLeaf(leafId(door.id, index)),
          leaf.x,
          leaf.z,
          leaf.heading + angle,
          leaf.length,
          doorHead,
          !solidToTheLens(swing),
        );
      });
    }

    /* The doors the data already has (a flat's front door) open on approach too. */
    for (const { object, asks } of front) {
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
      advance(
        swing,
        object.x,
        object.z,
        (asks ? !doorAnswered(object.id) : knockedAt(object, bodies)) ? NOBODY : people,
        step,
        asks ? { ...inwardReach(object), openBy: null } : inwardReach(object),
      );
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
      if (leaf !== undefined) {
        const want = doorObjectAngle(object, swing.open);
        const side = asks ? flip(inwardSide(object)) : inwardSide(object);
        /* It opens into the room and stands there, so open or shut the lens goes round it. */
        const flat = objectLeaf(object, leaf.position);
        const angle = side * clearAngle(flat, side, Math.abs(want), bodies);
        leaf.rotation.y = angle;
        setLeaf(
          hangLeaf(leafId(object.id, 0)),
          flat.x,
          flat.z,
          flat.heading + angle,
          flat.length,
          object.height,
        );
      }
    }

    drawLeaves(hinges.current.values(), drawn.current);

    perfStats.doorsHung = list.length + front.length;
    perfStats.doorsOpen = open;
  });

  /* A door that is not hung any more is nothing to the lens. */
  useEffect(
    () => () => {
      for (const door of list)
        for (let index = 0; index < door.leaves; index += 1) dropLeaf(leafId(door.id, index));
      for (const { object } of front) dropLeaf(leafId(object.id, 0));
    },
    [list, front],
  );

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
      {most === 0
        ? null
        : PIECES.map((piece) => (
            <instancedMesh
              /* Made again when there are more leaves to hold, never written past its end. */
              key={`${piece}-${String(most)}`}
              ref={(mesh) => {
                drawn.current[piece] = mesh;
                if (mesh !== null && piece === 'leaf') throwsShadow(mesh);
              }}
              args={[pieceGeometry(piece), doorMaterials()[piece], most]}
              /* A lever casts nothing: a hand's breadth of handle, and the edge is inside the leaf's own shadow. */
              castShadow={piece === 'leaf'}
              receiveShadow={piece === 'leaf'}
              /* The leaves are all over the home: one box round them is the whole of it. */
              frustumCulled={false}
            />
          ))}
    </group>
  );
}

/** What a leaf is made of. Each is one draw for every door in the home. */
type Piece = 'leaf' | 'pull' | 'edge';
const PIECES: readonly Piece[] = ['leaf', 'pull', 'edge'];

/** A metre cube, which each leaf and each edge stretches to its own size. */
let cube: BoxGeometry | null = null;
const pieceGeometry = (piece: Piece): BufferGeometry =>
  piece === 'pull' ? leverGeometry() : (cube ??= new BoxGeometry(1, 1, 1));

/**
 * Puts each instance where its hinge has swung it. Thirteen doors were 27
 * draws and 14 more in the shadow map, for boxes; they are four now.
 */
function drawLeaves(
  hinges: Iterable<readonly Group[]>,
  drawn: Readonly<Record<Piece, InstancedMesh | null>>,
): void {
  const count: Record<Piece, number> = { leaf: 0, pull: 0, edge: 0 };
  for (const leaves of hinges) {
    for (const hinge of leaves) {
      hinge.updateWorldMatrix(true, true);
      for (const part of hinge.children) {
        const piece = part.name as Piece;
        const mesh = drawn[piece];
        if (mesh === null || count[piece] >= mesh.instanceMatrix.count) continue;
        mesh.getMatrixAt(count[piece], before);
        if (!before.equals(part.matrixWorld)) {
          mesh.setMatrixAt(count[piece], part.matrixWorld);
          mesh.instanceMatrix.needsUpdate = true;
        }
        count[piece] += 1;
      }
    }
  }
  for (const piece of PIECES) {
    const mesh = drawn[piece];
    if (mesh !== null) mesh.count = count[piece];
  }
}

const before = new Matrix4();

const flip = (side: 1 | -1): 1 | -1 => (side === 1 ? -1 : 1);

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
 * The leaves' three materials, made once and shared by every door.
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
  leafMaterials = made;
  return made;
}

interface DoorLeavesProps {
  readonly door: Doorway;
  readonly height: number;
  readonly onHinges: (groups: Group[]) => void;
}

/** Where one doorway's leaf or pair is, each on a hinge group at its jamb; `drawLeaves` draws them. */
function DoorLeaves({ door, height, onHinges }: DoorLeavesProps): React.JSX.Element {
  const groups = useRef<(Group | null)[]>([]);
  const { gap, thickness } = AUTO_DOOR;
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
            <object3D
              name="leaf"
              position={[(reach * span) / 2, tall / 2, 0]}
              scale={[span, tall, thickness]}
            />
            {/* A black lever on both faces, at his elbow by the free edge; a cut leaf has none. */}
            {!door.cut && (
              <object3D
                name="pull"
                position={[reach * (span - AUTO_DOOR.lever.edge), LEVER_HEIGHT_M - gap, 0]}
                rotation={[0, reach === 1 ? 0 : Math.PI, 0]}
              />
            )}
            {/* The edge band the eye reads as a solid door rather than a board. */}
            <object3D
              name="edge"
              position={[reach * (span - 0.004), tall / 2, 0]}
              scale={[0.008, tall, thickness + 0.002]}
            />
          </group>
        );
      })}
    </group>
  );
}
