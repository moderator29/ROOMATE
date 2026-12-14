/**
 * Traffic at distance: every designed vehicle at its middle and far levels,
 * instanced, so a street of fifty cars costs a few draw calls per model.
 *
 * Each model is built once per level and baked: its wheels, lamps and trim
 * are frozen into a handful of merged surfaces — the paint (one colour per
 * car, from its maker's range), the glass, everything else in its own
 * colours, the front lamps, the rear lamps and a taxi's roof sign. A car
 * near the camera is drawn by its own `buildVehicle` group (wheels that
 * turn, its own lamps); past `midFromM` it joins the field, and past
 * `farFromM` it drops to the silhouette. Lane 12 owns where cars go; it
 * hands the field their places each frame.
 */

import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makerLook, type VehicleDesign } from '@roomate/content';
import { buildVehicle } from './build.ts';
import { LAMP_GLOW, type Detail, type Slot } from './materials.ts';
import { vehicleTextures } from './textures.ts';

/** One car in the field. */
export interface TrafficCar {
  readonly design: VehicleDesign;
  readonly x: number;
  readonly z: number;
  /** Radians about Y; 0 faces +Z. */
  readonly yaw: number;
  /** Index into the maker's paint range. */
  readonly paint: number;
}

type Surface = 'paint' | 'glass' | 'body' | 'front' | 'rear' | 'sign';
const SURFACES: readonly Surface[] = ['paint', 'glass', 'body', 'front', 'rear', 'sign'];

const SURFACE_OF: Partial<Readonly<Record<Slot, Surface | null>>> = {
  paint: 'paint',
  glass: 'glass',
  lens: null,
  head: 'front',
  drl: 'front',
  tail: 'rear',
  brake: 'rear',
  reverse: 'rear',
  sign: 'sign',
  shadow: null,
  headliner: null,
};

/** The shared materials of the whole field: six, whatever the street. */
function fieldMaterials(): Readonly<Record<Surface, MeshStandardMaterial>> {
  const lamp = (colour: string, glow: string): MeshStandardMaterial =>
    new MeshStandardMaterial({
      color: colour,
      emissive: glow,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    });
  return {
    paint: new MeshStandardMaterial({ color: '#ffffff', metalness: 0.45, roughness: 0.28 }),
    glass: new MeshStandardMaterial({ color: '#25313a', metalness: 0.65, roughness: 0.07 }),
    body: new MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.55 }),
    front: lamp('#eef2ff', '#f4f6ff'),
    rear: lamp('#5a0a0c', '#ff1622'),
    sign: lamp('#f3e2b0', '#ffc94a'),
  };
}

/** A model's surfaces at one level, baked into model space. */
function bake(design: VehicleDesign, detail: Detail): Map<Surface, BufferGeometry> {
  const car = buildVehicle(design, { detail });
  car.group.updateMatrixWorld(true);
  const parts = new Map<Surface, BufferGeometry[]>();
  car.group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const mesh = o as Mesh;
    const slot = mesh.name as Slot;
    const surface = slot in SURFACE_OF ? SURFACE_OF[slot] : 'body';
    if (surface === null || surface === undefined) return;
    const source = mesh.geometry;
    const g = (source.index === null ? source.clone() : source.toNonIndexed()).applyMatrix4(
      mesh.matrixWorld,
    );
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    if (surface === 'body') {
      // Everything else keeps its own colour, carried in the vertices.
      const material = mesh.material as Material & { color?: Color };
      const c = material.color ?? new Color('#202022');
      const n = g.getAttribute('position').count;
      const colours = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) colours.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new Float32BufferAttribute(colours, 3));
    }
    const list = parts.get(surface);
    if (list === undefined) parts.set(surface, [g]);
    else list.push(g);
  });
  const out = new Map<Surface, BufferGeometry>();
  for (const [surface, list] of parts) out.set(surface, mergeGeometries(list, false));
  return out;
}

interface Batch {
  readonly cars: TrafficCar[];
  readonly levels: Record<'mid' | 'far', InstancedMesh[]>;
}

export interface TrafficLamps {
  readonly lights: boolean;
  readonly brake: boolean;
}

export class TrafficField {
  readonly group = new Group();
  private readonly batches: Batch[] = [];
  private readonly shadow: InstancedMesh;
  private readonly materials = fieldMaterials();
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly one = new Vector3(1, 1, 1);
  private readonly where = new Vector3();
  private readonly colour = new Color();
  /** Triangles per car at each level, for the budget harness. */
  readonly trianglesPerCar = new Map<string, { mid: number; far: number }>();

  /** The cars inside `nearFromM` after the last update: the caller draws these itself. */
  readonly near: TrafficCar[] = [];

  constructor(
    cars: readonly TrafficCar[],
    private readonly nearFromM = 14,
    private readonly farFromM = 45,
  ) {
    const byDesign = new Map<VehicleDesign, TrafficCar[]>();
    for (const car of cars) {
      const list = byDesign.get(car.design);
      if (list === undefined) byDesign.set(car.design, [car]);
      else list.push(car);
    }
    for (const [design, list] of byDesign) {
      const levels = { mid: [] as InstancedMesh[], far: [] as InstancedMesh[] };
      const counts = { mid: 0, far: 0 };
      for (const detail of ['mid', 'far'] as const) {
        const baked = bake(design, detail);
        for (const surface of SURFACES) {
          const geometry = baked.get(surface);
          if (geometry === undefined) continue;
          counts[detail] += geometry.getAttribute('position').count / 3;
          const mesh = new InstancedMesh(geometry, this.materials[surface], list.length);
          mesh.name = `${design.id}:${detail}:${surface}`;
          mesh.castShadow = surface === 'paint' && detail === 'mid';
          mesh.frustumCulled = false;
          mesh.count = 0;
          levels[detail].push(mesh);
          this.group.add(mesh);
        }
      }
      this.trianglesPerCar.set(design.id, counts);
      this.batches.push({ cars: list, levels });
    }
    // One soft shadow card per car, all in one draw.
    const card = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    card.translate(0, 0.004, 0);
    this.shadow = new InstancedMesh(
      card,
      new MeshStandardMaterial({
        color: '#000000',
        transparent: true,
        depthWrite: false,
        alphaMap: vehicleTextures().shadow,
        opacity: 0.85,
      }),
      cars.length,
    );
    this.shadow.renderOrder = -1;
    this.shadow.frustumCulled = false;
    let i = 0;
    for (const car of cars) {
      this.turn.setFromAxisAngle(this.up, car.yaw);
      this.where.set(car.x, 0, car.z);
      const size = new Vector3(car.design.dims.widthM * 1.25, 1, car.design.dims.lengthM * 1.12);
      this.shadow.setMatrixAt(i, this.matrix.compose(this.where, this.turn, size));
      i += 1;
    }
    this.group.add(this.shadow);
  }

  /**
   * Sort every car into its level by distance from `eye`, and place it. A car
   * inside `nearFromM` leaves the field for `near`, to be drawn whole.
   */
  update(eye: Vector3): void {
    this.near.length = 0;
    for (const batch of this.batches) {
      const index = { mid: 0, far: 0 };
      for (const car of batch.cars) {
        const distance = Math.hypot(car.x - eye.x, car.z - eye.z);
        if (distance < this.nearFromM) {
          this.near.push(car);
          continue;
        }
        const level = distance < this.farFromM ? 'mid' : 'far';
        this.turn.setFromAxisAngle(this.up, car.yaw);
        this.where.set(car.x, 0, car.z);
        this.matrix.compose(this.where, this.turn, this.one);
        const look = makerLook(car.design.maker);
        const paint = look.paints[car.paint % look.paints.length];
        this.colour.set(paint?.hex ?? '#888888');
        for (const mesh of batch.levels[level]) {
          mesh.setMatrixAt(index[level], this.matrix);
          if (mesh.material === this.materials.paint) mesh.setColorAt(index[level], this.colour);
        }
        index[level] += 1;
      }
      for (const level of ['mid', 'far'] as const) {
        for (const mesh of batch.levels[level]) {
          mesh.count = index[level];
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
        }
      }
    }
    this.shadow.instanceMatrix.needsUpdate = true;
  }

  /** Every car's lamps at once: headlamps after dark, brake lamps in a queue. */
  setLamps(state: TrafficLamps): void {
    this.materials.front.emissiveIntensity = state.lights
      ? LAMP_GLOW.head.on
      : LAMP_GLOW.drl.off * 0.4;
    this.materials.rear.emissiveIntensity = state.brake
      ? LAMP_GLOW.brake.on
      : state.lights
        ? LAMP_GLOW.tail.on
        : LAMP_GLOW.tail.off;
  }

  /** Draw calls this field costs now: one per non-empty instanced surface, plus shadows. */
  drawCalls(): number {
    let calls = 1;
    for (const batch of this.batches) {
      for (const level of ['mid', 'far'] as const) {
        for (const mesh of batch.levels[level]) if (mesh.count > 0) calls += 1;
      }
    }
    return calls;
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof InstancedMesh) (o.geometry as BufferGeometry).dispose();
    });
    for (const material of Object.values(this.materials)) material.dispose();
    this.group.removeFromParent();
  }
}

/**
 * A test street for the showroom and the tests: moving lanes both ways and a
 * parked row at each kerb. A shot of the field, not the game's density, which
 * stays moderate and is Lane 12's.
 */
export function sampleStreet(designs: readonly VehicleDesign[], count: number): TrafficCar[] {
  const cars: TrafficCar[] = [];
  const lanes: readonly { x: number; yaw: number; gap: number; parked: boolean }[] = [
    { x: -5.7, yaw: Math.PI, gap: 6.2, parked: true },
    { x: -3.5, yaw: Math.PI, gap: 11, parked: false },
    { x: -1.6, yaw: Math.PI, gap: 14, parked: false },
    { x: 1.6, yaw: 0, gap: 12, parked: false },
    { x: 3.5, yaw: 0, gap: 15, parked: false },
    { x: 5.7, yaw: 0, gap: 6.4, parked: true },
  ];
  let n = 0;
  let row = 0;
  while (n < count) {
    for (const lane of lanes) {
      if (n >= count) break;
      const design = designs[(n * 5 + row) % designs.length];
      if (design === undefined) break;
      // Parked cars sit square in evenly spaced bays (the founder's neat
      // street); moving lanes are staggered so no two line up abreast.
      const jitter = lane.parked ? 0 : ((n * 7919) % 13) / 13;
      const z = 8 + row * lane.gap + jitter * lane.gap * 0.6 + (lane.parked ? 0 : 3);
      cars.push({ design, x: lane.x, z, yaw: lane.yaw, paint: (n * 3 + row) % 6 });
      n += 1;
    }
    row += 1;
  }
  return cars;
}
