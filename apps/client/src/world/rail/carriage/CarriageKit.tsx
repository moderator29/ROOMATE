/**
 * The carriage kit, drawn on every car of a train (TR-01, TR-02).
 *
 * One instanced mesh per material slot, one instance per car, so a train of
 * any length costs the same handful of draw calls. The hand straps are two
 * meshes of their own, one per rail, swung about the rail by how hard the
 * train is pulling away or braking, with a little sway on top while it runs.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type InstancedMesh,
  type Material,
} from 'three';
import { RAIL_SEAT } from '@roomate/content';
import { RAIL_Y, buildCarriageKit, joinedSlot, type CarriageSlot } from './carriageKit.ts';
import { routeStripTexture } from './routeStrip.ts';

/** The rails the straps hang from, across the car. */
const RAIL_Z = 0.62;
/** How far a strap swings per metre a second squared, radians, and the most it swings. */
const SWING_PER_MPS2 = 0.09;
const SWING_MAX = 0.32;
/** The running sway: radians, and how fast. */
const SWAY = 0.025;
const SWAY_RATE = 1.7;

const SLOTS: readonly CarriageSlot[] = [
  'moquette',
  'plastic',
  'steel',
  'rubber',
  'glass',
  'lit',
  'button',
  'route',
];

function slotMaterial(slot: CarriageSlot, route: ReturnType<typeof routeStripTexture>): Material {
  switch (slot) {
    case 'moquette':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    case 'steel':
      return new MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.28 });
    case 'rubber':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    case 'glass':
      return new MeshStandardMaterial({
        color: '#dfe9ee',
        transparent: true,
        opacity: 0.22,
        roughness: 0.05,
        side: DoubleSide,
        depthWrite: false,
      });
    case 'lit':
      return new MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fff6e8',
        emissiveIntensity: 1.4,
      });
    case 'button':
      return new MeshStandardMaterial({
        color: '#e3b54a',
        emissive: '#c8912a',
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.35,
      });
    case 'route':
      return new MeshStandardMaterial({
        map: route,
        color: route === null ? '#f4f2ec' : '#ffffff',
        roughness: 0.6,
      });
    default:
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  }
}

/**
 * Texture coordinates for the route strips: along each bench run, left to
 * right as a rider facing it reads it, and up the strip.
 */
function routeUvs(geometry: BufferGeometry): void {
  const at = geometry.getAttribute('position');
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const y = at.getY(i);
    const z = at.getZ(i);
    const bench = RAIL_SEAT.benches.find(([from, to]) => x >= from - 0.01 && x <= to + 0.01);
    const [from, to] = bench ?? [x, x + 1];
    const along = (x - from) / Math.max(0.01, to - from);
    uv[i * 2] = z > 0 ? along : 1 - along;
    uv[i * 2 + 1] = Math.min(1, Math.max(0, (y - 1.925) / 0.11));
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

export interface CarriageKitProps {
  readonly lineId: string;
  /** Each car's middle along the train, in the train's own frame. */
  readonly centres: readonly number[];
  /** The train's position along its track this frame, metres, read every frame. */
  readonly travelRef: { readonly current: number };
}

export function CarriageKit({ lineId, centres, travelRef }: CarriageKitProps): React.JSX.Element {
  const kit = useMemo(() => {
    const built = buildCarriageKit();
    const route = routeStripTexture(lineId);
    const slots = SLOTS.flatMap((slot) => {
      const geometry = joinedSlot(built.parts, slot);
      if (geometry === null) return [];
      if (slot === 'route') routeUvs(geometry);
      return [{ slot, geometry, material: slotMaterial(slot, route) }];
    });
    /* The straps, split by rail, each moved so its rail is its own origin. */
    const sides = ([-1, 1] as const).map((side) => {
      const geometry = built.straps;
      const at = geometry.getAttribute('position');
      const keep: number[] = [];
      for (let t = 0; t < at.count; t += 3) {
        if (Math.sign(at.getZ(t)) === side) keep.push(t);
      }
      const position = new Float32Array(keep.length * 9);
      const normal = new Float32Array(keep.length * 9);
      const colour = new Float32Array(keep.length * 9);
      const n = geometry.getAttribute('normal');
      const c = geometry.getAttribute('color');
      keep.forEach((t, k) => {
        for (let v = 0; v < 3; v += 1) {
          const i = t + v;
          const o = (k * 3 + v) * 3;
          position.set([at.getX(i), at.getY(i) - RAIL_Y, at.getZ(i) - side * RAIL_Z], o);
          normal.set([n.getX(i), n.getY(i), n.getZ(i)], o);
          colour.set([c.getX(i), c.getY(i), c.getZ(i)], o);
        }
      });
      const own = new BufferGeometry();
      own.setAttribute('position', new BufferAttribute(position, 3));
      own.setAttribute('normal', new BufferAttribute(normal, 3));
      own.setAttribute('color', new BufferAttribute(colour, 3));
      own.computeBoundingSphere();
      return { side, geometry: own };
    });
    const strapMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    return { slots, sides, strapMaterial, straps: built.straps };
  }, [lineId]);

  useEffect(
    () => () => {
      for (const { geometry, material } of kit.slots) {
        geometry.dispose();
        material.dispose();
      }
      for (const { geometry } of kit.sides) geometry.dispose();
      kit.straps.dispose();
      kit.strapMaterial.dispose();
    },
    [kit],
  );

  const meshes = useRef(new Map<string, InstancedMesh>());
  const strapMeshes = useRef<(InstancedMesh | null)[]>([null, null]);
  useLayoutEffect(() => {
    const m = new Matrix4();
    for (const mesh of meshes.current.values()) {
      centres.forEach((x, i) => mesh.setMatrixAt(i, m.makeTranslation(x, 0, 0)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [centres, kit]);

  /* Speed and pull from the train's own travel, eased so a frame's jitter is not a lurch. */
  const motion = useRef({ last: Number.NaN, speed: 0, pull: 0, clock: 0 });
  const scratch = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      roll: new Quaternion(),
      at: new Vector3(),
      one: new Vector3(1, 1, 1),
      across: new Vector3(0, 0, 1),
      along: new Vector3(1, 0, 0),
    }),
    [],
  );
  useFrame((_, delta) => {
    const s = motion.current;
    const dt = Math.max(delta, 1e-3);
    const travel = travelRef.current;
    const speed = Number.isNaN(s.last) ? 0 : (travel - s.last) / dt;
    s.last = travel;
    const pull = (speed - s.speed) / dt;
    s.speed += (speed - s.speed) * Math.min(1, dt * 6);
    s.pull += (pull - s.pull) * Math.min(1, dt * 3);
    s.clock += dt;
    const moving = Math.min(1, Math.abs(s.speed) / 4);
    kit.sides.forEach(({ side }, k) => {
      const mesh = strapMeshes.current[k];
      if (mesh === null || mesh === undefined) return;
      /* A pull along the car swings the straps back about an axis across it. */
      const swing = Math.max(-SWING_MAX, Math.min(SWING_MAX, -s.pull * SWING_PER_MPS2));
      centres.forEach((x, i) => {
        const sway = moving * SWAY * Math.sin(s.clock * SWAY_RATE + i * 0.9 + side);
        scratch.q.setFromAxisAngle(scratch.across, swing);
        scratch.q.multiply(scratch.roll.setFromAxisAngle(scratch.along, sway));
        scratch.at.set(x, RAIL_Y, side * RAIL_Z);
        scratch.m.compose(scratch.at, scratch.q, scratch.one);
        mesh.setMatrixAt(i, scratch.m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group>
      {kit.slots.map(({ slot, geometry, material }) => (
        <instancedMesh
          key={slot}
          ref={(mesh: InstancedMesh | null) => {
            if (mesh === null) meshes.current.delete(slot);
            else meshes.current.set(slot, mesh);
          }}
          args={[geometry, material, centres.length]}
          castShadow={false}
          frustumCulled={false}
        />
      ))}
      {kit.sides.map(({ side, geometry }, k) => (
        <instancedMesh
          key={`straps-${String(side)}`}
          ref={(mesh: InstancedMesh | null) => {
            strapMeshes.current[k] = mesh;
          }}
          args={[geometry, kit.strapMaterial, centres.length]}
          castShadow={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
