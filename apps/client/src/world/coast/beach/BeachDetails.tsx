/**
 * The small things on the beach (`beachDetails.ts`), drawn: instanced
 * where there are many, and moving where real ones move: the bunting
 * flutters, the beach ball goes back and forth between two players, and
 * gulls wheel over the sand.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type InstancedMesh,
  type Mesh,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COAST_BEACH } from '@roomate/content';
import { BEACH_STRIP_METRES, type BeachLayout, type Placed } from './beachLayout.ts';
import { beachDetails } from './beachDetails.ts';
import { MergeLocal } from '../MergeLocal.tsx';

const PAILS = ['#e0533f', '#2f8f9c', '#f5b427'] as const;
/** The tubs under the cart's glass: strawberry, vanilla, chocolate, pistachio. */
const SCOOPS: readonly (readonly [number, string])[] = [
  [-0.45, '#f2a7b6'],
  [-0.15, '#f6e3b0'],
  [0.15, '#8b5a3c'],
  [0.45, '#a9d18e'],
];
const FLAGS = ['#e0533f', '#f5b427', '#2f8f9c', '#f2f0eb', '#7ba169'] as const;

function merge(parts: BufferGeometry[]): BufferGeometry {
  const out = mergeGeometries(
    parts.map((p) => (p.index === null ? p : p.toNonIndexed())),
    false,
  );
  for (const p of parts) p.dispose();
  if (out === null) throw new Error('Beach detail geometry would not merge.');
  out.computeVertexNormals();
  return out;
}

function moved(g: BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0): BufferGeometry {
  if (rx !== 0) g.rotateX(rx);
  if (rz !== 0) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

/** A sandcastle: a keep and four turrets on a mound; `kicked` slumps half of it. */
function sandcastleGeometry(kicked: boolean): BufferGeometry {
  const parts: BufferGeometry[] = [moved(new CylinderGeometry(0.55, 0.7, 0.18, 14), 0, 0.09, 0)];
  parts.push(moved(new CylinderGeometry(0.22, 0.26, 0.36, 10), 0, 0.36, 0));
  parts.push(moved(new ConeGeometry(0.18, 0.16, 10), 0, 0.62, 0));
  [0, 1, 2, 3].forEach((i) => {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const fallen = kicked && i < 2;
    const t = new CylinderGeometry(0.11, 0.13, fallen ? 0.08 : 0.24, 8);
    parts.push(moved(t, Math.cos(a) * 0.36, fallen ? 0.2 : 0.3, Math.sin(a) * 0.36));
  });
  return merge(parts);
}

function bucketGeometry(): BufferGeometry {
  const pail = new CylinderGeometry(0.13, 0.1, 0.2, 14, 1, true);
  const base = new CylinderGeometry(0.1, 0.1, 0.01, 14);
  const handle = new TorusGeometry(0.12, 0.008, 4, 16, Math.PI);
  return merge([moved(pail, 0, 0.1, 0), moved(base, 0, 0.005, 0), moved(handle, 0, 0.2, 0)]);
}

function spadeGeometry(): BufferGeometry {
  const blade = new BoxGeometry(0.12, 0.01, 0.15);
  const shaft = new CylinderGeometry(0.012, 0.012, 0.36, 6);
  return merge([moved(blade, 0, 0.02, 0), moved(shaft, 0, 0.03, 0.25, Math.PI / 2)]);
}

function deckChairGeometry(half: 0 | 1): BufferGeometry {
  if (half === 1) {
    /* The canvas sling, sagging between the rails. */
    const sling = new BoxGeometry(0.5, 0.012, 1.0, 1, 1, 6);
    const p = sling.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      const z = p.getZ(i);
      p.setY(i, p.getY(i) - Math.cos((z / 1.0) * Math.PI) * 0.06);
    }
    return moved(sling, 0, 0.42, -0.05, -0.75);
  }
  const parts: BufferGeometry[] = [];
  for (const x of [-0.28, 0.28]) {
    parts.push(moved(new BoxGeometry(0.03, 0.03, 1.15), x, 0.42, -0.05, -0.75));
    parts.push(moved(new BoxGeometry(0.03, 0.03, 0.62), x, 0.2, 0.3, 0.9));
  }
  parts.push(moved(new BoxGeometry(0.6, 0.03, 0.03), 0, 0.02, 0.5));
  return merge(parts);
}

function surfboardGeometry(): BufferGeometry {
  const board = new SphereGeometry(1, 16, 8);
  board.scale(0.26, 1.05, 0.035);
  /* Leaning back against the wall. */
  return moved(board, 0, 1.0, 0, 0, 0.18);
}

/** One pennant of bunting, a triangle hanging from the string. */
function pennantGeometry(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.3, 0], 3));
  g.computeVertexNormals();
  return g;
}

/** A gull: body, head and two wings hinged at the shoulder (`wings` is flapped in place). */
function gullBody(): BufferGeometry {
  const body = new SphereGeometry(1, 10, 6);
  body.scale(0.07, 0.07, 0.2);
  const head = moved(new SphereGeometry(0.05, 8, 6), 0, 0.03, 0.18);
  const tail = new ConeGeometry(0.05, 0.14, 6);
  return merge([body, head, moved(tail, 0, 0, -0.22, -Math.PI / 2)]);
}

function gullWing(side: 1 | -1): BufferGeometry {
  const g = new BufferGeometry();
  const s = side;
  g.setAttribute(
    'position',
    new Float32BufferAttribute([0, 0, 0.07, s * 0.55, 0, -0.02, s * 0.3, 0, -0.1, 0, 0, -0.06], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

const M = new Matrix4();
const Q = new Quaternion();
const UP = new Vector3(0, 1, 0);
const P = new Vector3();
const ONE = new Vector3(1, 1, 1);
const C = new Color();

interface DetailSet {
  readonly key: string;
  readonly geometry: BufferGeometry;
  readonly material: MeshStandardMaterial;
  readonly items: readonly Placed[];
  readonly colours?: readonly string[];
}

function Instanced({ set }: { readonly set: DetailSet }): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    set.items.forEach((item, i) => {
      M.compose(P.set(item.x, item.y, item.z), Q.setFromAxisAngle(UP, item.turn), ONE);
      mesh.setMatrixAt(i, M);
      if (set.colours !== undefined) {
        mesh.setColorAt(i, C.set(set.colours[item.colour % set.colours.length] ?? '#ffffff'));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [set]);
  if (set.items.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[set.geometry, set.material, set.items.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

/** Pennants along each string, sagging, fluttering a little in the breeze. */
function Bunting({
  strings,
  material,
}: {
  readonly strings: readonly (readonly [Placed, Placed])[];
  readonly material: MeshStandardMaterial;
}): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(pennantGeometry, []);
  const flags = useMemo(() => {
    const out: { x: number; y: number; z: number; k: number }[] = [];
    for (const [a, b] of strings) {
      const span = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.floor(span / 0.6);
      for (let i = 1; i < n; i += 1) {
        const t = i / n;
        const sag = Math.sin(t * Math.PI) * 0.45;
        out.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y - sag,
          z: a.z + (b.z - a.z) * t,
          k: out.length,
        });
      }
    }
    return out;
  }, [strings]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    flags.forEach((_, i) => mesh.setColorAt(i, C.set(FLAGS[i % FLAGS.length] ?? '#ffffff')));
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }, [flags]);
  const swing = useMemo(() => new Quaternion(), []);
  const axis = useMemo(() => new Vector3(1, 0, 0), []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (mesh === null) return;
    const t = clock.elapsedTime;
    flags.forEach((f, i) => {
      swing.setFromAxisAngle(axis, 0.35 + Math.sin(t * 3.1 + f.k * 0.7) * 0.22);
      M.compose(P.set(f.x, f.y, f.z), swing, ONE);
      mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <instancedMesh ref={ref} args={[geometry, material, flags.length]} frustumCulled={false} />
  );
}

/** The ball: back and forth in a high lob, every 2.4 seconds. */
function BeachBall({
  from,
  to,
}: {
  readonly from: Placed;
  readonly to: Placed;
}): React.JSX.Element {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (mesh === null) return;
    const cycle = (clock.elapsedTime / 2.4) % 2;
    const u = cycle < 1 ? cycle : 2 - cycle;
    mesh.position.set(
      from.x + (to.x - from.x) * u,
      from.y + 1.4 + Math.sin(u * Math.PI) * 2.6,
      from.z + (to.z - from.z) * u,
    );
    mesh.rotation.set(clock.elapsedTime * 3, clock.elapsedTime * 2, 0);
  });
  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[0.2, 16, 12]} />
      <meshStandardMaterial color="#f5b427" roughness={0.35} />
    </mesh>
  );
}

const GULLS = 9;

/** Gulls wheeling over the sand on slow circles, flapping and gliding. */
function Gulls(): React.JSX.Element {
  const bodies = useRef<InstancedMesh>(null);
  const left = useRef<InstancedMesh>(null);
  const right = useRef<InstancedMesh>(null);
  const g = useMemo(() => ({ body: gullBody(), left: gullWing(-1), right: gullWing(1) }), []);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.7, side: DoubleSide }),
    [],
  );
  useEffect(
    () => () => {
      g.body.dispose();
      g.left.dispose();
      g.right.dispose();
      material.dispose();
    },
    [g, material],
  );
  const flap = useMemo(() => new Quaternion(), []);
  const turn = useMemo(() => new Quaternion(), []);
  const bank = useMemo(() => new Quaternion(), []);
  const fwd = useMemo(() => new Vector3(0, 0, 1), []);
  const across = useMemo(() => new Vector3(0, 0, 1), []);
  const W = useMemo(() => new Matrix4(), []);
  const R = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < GULLS; i += 1) {
      const cx =
        COAST_BEACH.busy.fromX +
        12 +
        ((i * 37) % (COAST_BEACH.busy.toX - COAST_BEACH.busy.fromX - 24));
      const cz = COAST_BEACH.waterlineZ + 4 + (i % 3) * 5;
      const r = 6 + (i % 4) * 2.5;
      const dir = i % 2 === 0 ? 1 : -1;
      const a = t * (0.22 + (i % 3) * 0.05) * dir + i * 1.7;
      P.set(
        cx + Math.cos(a) * r,
        9 + (i % 4) * 1.8 + Math.sin(t * 0.5 + i) * 0.6,
        cz + Math.sin(a) * r,
      );
      turn.setFromAxisAngle(UP, -a * 1 + (dir > 0 ? Math.PI : 0));
      bank.setFromAxisAngle(fwd, dir * 0.35);
      Q.copy(turn).multiply(bank);
      M.compose(P, Q, ONE);
      bodies.current?.setMatrixAt(i, M);
      /* Bursts of flapping between glides. */
      const flapping = Math.sin(t * 0.6 + i * 2.1) > 0.3;
      const beat = flapping ? Math.sin(t * 11 + i) * 0.6 : 0.08;
      flap.setFromAxisAngle(across, beat);
      W.copy(M).multiply(R.makeRotationFromQuaternion(flap));
      left.current?.setMatrixAt(i, W);
      flap.setFromAxisAngle(across, -beat);
      W.copy(M).multiply(R.makeRotationFromQuaternion(flap));
      right.current?.setMatrixAt(i, W);
    }
    for (const mesh of [bodies.current, left.current, right.current]) {
      if (mesh !== null) mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group name="coast-gulls">
      <instancedMesh ref={bodies} args={[g.body, material, GULLS]} frustumCulled={false} />
      <instancedMesh ref={left} args={[g.left, material, GULLS]} frustumCulled={false} />
      <instancedMesh ref={right} args={[g.right, material, GULLS]} frustumCulled={false} />
    </group>
  );
}

/** The ice-cream cart: a box on wheels, a striped canopy and the tubs under glass. */
function IceCreamCart({ at }: { readonly at: Placed }): React.JSX.Element {
  return (
    <group position={[at.x, at.y, at.z]} name="coast-ice-cream">
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.8, 0.8]} />
        <meshStandardMaterial color="#f2efe8" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.98, -0.05]}>
        <boxGeometry args={[1.3, 0.06, 0.6]} />
        <meshStandardMaterial color="#cfe7ee" roughness={0.1} transparent opacity={0.55} />
      </mesh>
      {SCOOPS.map(([x, colour]) => (
        <mesh key={x} position={[x, 0.97, -0.05]}>
          <sphereGeometry args={[0.1, 10, 6]} />
          <meshStandardMaterial color={colour} roughness={0.8} />
        </mesh>
      ))}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.16, 0.42]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.15, 0.04, 6, 14]} />
          <meshStandardMaterial color="#3a3c40" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.65, 1.4, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.8, 6]} />
        <meshStandardMaterial color="#d8dcdf" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0.65, 2.3, 0]} castShadow>
        <coneGeometry args={[1.0, 0.35, 10, 1, true]} />
        <meshStandardMaterial color="#f2a7b6" roughness={0.85} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function DroppedCone({ at }: { readonly at: Placed }): React.JSX.Element {
  return (
    <group position={[at.x, at.y + 0.04, at.z]} rotation={[0, at.turn, Math.PI / 2.3]}>
      <mesh position={[0, 0.06, 0]}>
        <coneGeometry args={[0.04, 0.13, 10]} />
        <meshStandardMaterial color="#d9a25e" roughness={0.9} />
      </mesh>
      <mesh position={[0.02, -0.03, 0]} scale={[1.3, 0.55, 1.3]}>
        <sphereGeometry args={[0.06, 10, 6]} />
        <meshStandardMaterial color="#f2a7b6" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** The small things only the near frame reads: a phone's low tier leaves them off. */
const SMALL = new Set(['bucket', 'spade', 'sunscreen', 'book']);

export function BeachDetails({
  layout,
  smallThings,
}: {
  readonly layout: BeachLayout;
  readonly smallThings: boolean;
}): React.JSX.Element {
  const d = useMemo(() => beachDetails(layout), [layout]);
  const sets = useMemo<readonly DetailSet[]>(() => {
    const sand = new MeshStandardMaterial({ color: '#d8c19a', roughness: 0.95 });
    const plastic = new MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.45,
      side: DoubleSide,
    });
    const wood = new MeshStandardMaterial({ color: '#b98e66', roughness: 0.7 });
    const canvas = new MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.85,
      side: DoubleSide,
    });
    const buoy = new MeshStandardMaterial({ color: '#e45a2e', roughness: 0.55 });
    const pole = new MeshStandardMaterial({ color: '#e9e2d4', roughness: 0.5 });
    const flag = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: DoubleSide });
    const lifted = d.book === null ? [] : [d.book];
    const kicked = d.sandcastles.filter((s) => s.colour === 1);
    const whole = d.sandcastles.filter((s) => s.colour !== 1);
    const flagPole = moved(new CylinderGeometry(0.03, 0.035, 2.6, 6), 0, 1.3, 0);
    const flagCloth = new BufferGeometry();
    /* Half red, half yellow, cut on the diagonal. */
    flagCloth.setAttribute(
      'position',
      new Float32BufferAttribute(
        [0, 2.55, 0, 0.75, 2.55, 0, 0, 2.05, 0, 0.75, 2.55, 0, 0.75, 2.05, 0, 0, 2.05, 0],
        3,
      ),
    );
    flagCloth.setAttribute(
      'color',
      new Float32BufferAttribute(
        [
          0.88, 0.33, 0.25, 0.88, 0.33, 0.25, 0.88, 0.33, 0.25, 0.96, 0.71, 0.15, 0.96, 0.71, 0.15,
          0.96, 0.71, 0.15,
        ],
        3,
      ),
    );
    flagCloth.computeVertexNormals();
    flag.vertexColors = true;
    return [
      { key: 'castle', geometry: sandcastleGeometry(false), material: sand, items: whole },
      { key: 'castle-kicked', geometry: sandcastleGeometry(true), material: sand, items: kicked },
      {
        key: 'bucket',
        geometry: bucketGeometry(),
        material: plastic,
        items: d.buckets,
        colours: PAILS,
      },
      {
        key: 'spade',
        geometry: spadeGeometry(),
        material: plastic,
        items: d.spades,
        colours: PAILS,
      },
      {
        key: 'sunscreen',
        geometry: moved(new CylinderGeometry(0.035, 0.04, 0.16, 10), 0, 0, 0, Math.PI / 2),
        material: plastic,
        items: d.sunscreen,
        colours: ['#f08a2c', '#f2f0eb'],
      },
      {
        key: 'book',
        geometry: moved(new BoxGeometry(0.16, 0.025, 0.22), 0, 0.012, 0),
        material: plastic,
        items: lifted,
        colours: ['#2f6f8f'],
      },
      { key: 'flag-pole', geometry: flagPole, material: pole, items: d.swimFlags },
      { key: 'flag-cloth', geometry: flagCloth, material: flag, items: d.swimFlags },
      {
        key: 'lifebuoy',
        geometry: new TorusGeometry(0.3, 0.075, 10, 24),
        material: buoy,
        items: d.lifebuoys,
      },
      {
        key: 'deckchair-frame',
        geometry: deckChairGeometry(0),
        material: wood,
        items: d.deckChairs,
      },
      {
        key: 'deckchair-sling',
        geometry: deckChairGeometry(1),
        material: canvas,
        items: d.deckChairs,
        colours: ['#2f8f9c', '#e0533f', '#f5b427'],
      },
      {
        key: 'surfboard',
        geometry: surfboardGeometry(),
        material: plastic,
        items: d.surfboards,
        colours: ['#f2f0eb', '#2f8f9c', '#f5b427'],
      },
      {
        key: 'bunting-post',
        geometry: moved(new CylinderGeometry(0.04, 0.05, 3.4, 6), 0, -1.7, 0),
        material: pole,
        items: [...d.bunting.map(([a]) => a), ...d.bunting.slice(-1).map(([, b]) => b)],
      },
    ];
  }, [d]);
  const pennant = useMemo(
    () => new MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: DoubleSide }),
    [],
  );
  useEffect(
    () => () => {
      for (const s of sets) s.geometry.dispose();
      new Set(sets.map((s) => s.material)).forEach((m) => m.dispose());
      pennant.dispose();
    },
    [sets, pennant],
  );
  return (
    <group name="coast-beach-details">
      {/* Laid out once and never moved: one mesh per look per strip of beach. */}
      <MergeLocal key={smallThings ? 'all' : 'lean'} instances cell={BEACH_STRIP_METRES} oneShadow>
        {sets
          .filter((set) => smallThings || !SMALL.has(set.key))
          .map((set) => (
            <Instanced key={set.key} set={set} />
          ))}
      </MergeLocal>
      <Bunting strings={d.bunting} material={pennant} />
      <BeachBall from={d.ball.from} to={d.ball.to} />
      <IceCreamCart at={d.iceCream} />
      <DroppedCone at={d.droppedCone} />
      <Gulls />
    </group>
  );
}
