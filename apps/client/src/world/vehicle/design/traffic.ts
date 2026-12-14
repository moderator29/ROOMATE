/**
 * Traffic at distance: every designed vehicle at its middle and far levels,
 * batched, so a street of fifty cars of every model costs seven draw calls.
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
  BatchedMesh,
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
  /** How far the wheels have turned and the front pair is over, for a car drawn whole. */
  readonly spin?: number;
  readonly steer?: number;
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

export interface TrafficLamps {
  readonly lights: boolean;
  readonly brake: boolean;
}

type Level = 'mid' | 'far';

/** One surface of the whole street: every model's shape for it, in one draw. */
interface Layer {
  readonly mesh: BatchedMesh;
  /** The geometry id of each model at each level, where it has this surface. */
  readonly ids: Map<VehicleDesign, Partial<Record<Level, number>>>;
  /** Instances made so far, reused frame to frame. */
  readonly instances: number[];
  used: number;
}

/**
 * The street's traffic at the middle and far distance, in seven draw calls
 * whatever the street holds: one `BatchedMesh` per surface carries every
 * model at both levels, and one instanced card carries every shadow. Made
 * once for the models a street can show and room for `capacity` cars;
 * handed where every car is, each frame, by `update`.
 */
export class TrafficField {
  readonly group = new Group();
  private readonly layers = new Map<Surface, Layer>();
  private readonly designs: ReadonlySet<VehicleDesign>;
  private readonly shadow: InstancedMesh;
  private readonly materials = fieldMaterials();
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly one = new Vector3(1, 1, 1);
  private readonly where = new Vector3();
  private readonly size = new Vector3();
  private readonly colour = new Color();
  /** Triangles per car at each level, for the budget harness. */
  readonly trianglesPerCar = new Map<string, { mid: number; far: number }>();

  /** The cars inside `nearFromM` after the last update: the caller draws these itself. */
  readonly near: TrafficCar[] = [];

  constructor(
    designs: readonly VehicleDesign[],
    private readonly capacity: number,
    private readonly nearFromM = 14,
    private readonly farFromM = 45,
    private readonly cullFromM = 140,
  ) {
    this.designs = new Set(designs);
    const baked = new Map<VehicleDesign, Record<Level, Map<Surface, BufferGeometry>>>();
    for (const design of designs) {
      const levels = { mid: bake(design, 'mid'), far: bake(design, 'far') };
      baked.set(design, levels);
      const count = (level: Level): number =>
        [...levels[level].values()].reduce((n, g) => n + g.getAttribute('position').count / 3, 0);
      this.trianglesPerCar.set(design.id, { mid: count('mid'), far: count('far') });
    }
    for (const surface of SURFACES) {
      let vertices = 0;
      for (const levels of baked.values()) {
        for (const level of ['mid', 'far'] as const) {
          vertices += levels[level].get(surface)?.getAttribute('position').count ?? 0;
        }
      }
      if (vertices === 0) continue;
      const mesh = new BatchedMesh(capacity, vertices, vertices, this.materials[surface]);
      mesh.name = `traffic:${surface}`;
      mesh.castShadow = surface === 'paint';
      mesh.perObjectFrustumCulled = true;
      mesh.sortObjects = surface === 'glass';
      const ids = new Map<VehicleDesign, Partial<Record<Level, number>>>();
      for (const [design, levels] of baked) {
        const entry: Partial<Record<Level, number>> = {};
        for (const level of ['mid', 'far'] as const) {
          const geometry = levels[level].get(surface);
          if (geometry !== undefined) entry[level] = mesh.addGeometry(geometry);
        }
        ids.set(design, entry);
      }
      this.layers.set(surface, { mesh, ids, instances: [], used: 0 });
      this.group.add(mesh);
    }
    for (const levels of baked.values()) {
      for (const level of ['mid', 'far'] as const)
        for (const g of levels[level].values()) g.dispose();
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
      capacity,
    );
    this.shadow.renderOrder = -1;
    this.shadow.frustumCulled = false;
    this.shadow.count = 0;
    this.group.add(this.shadow);
  }

  /** The next free instance of a layer, showing `geometry`. */
  private claim(layer: Layer, geometry: number): number {
    let instance = layer.instances[layer.used];
    if (instance === undefined) {
      instance = layer.mesh.addInstance(geometry);
      layer.instances.push(instance);
    } else {
      layer.mesh.setGeometryIdAt(instance, geometry);
      layer.mesh.setVisibleAt(instance, true);
    }
    layer.used += 1;
    return instance;
  }

  /**
   * Place every car, by distance from `eye`: a car inside `nearFromM` whose
   * whole model `nearReady` says is built leaves the field for `near`; the
   * rest are drawn at the middle level to `farFromM`, as silhouettes to
   * `cullFromM`, and not at all beyond. A car of a model the field was not
   * made for is skipped, and so is any car past the field's capacity.
   */
  update(
    eye: Vector3,
    cars: readonly TrafficCar[],
    nearReady: (design: VehicleDesign) => boolean = () => true,
  ): void {
    this.near.length = 0;
    for (const layer of this.layers.values()) layer.used = 0;
    let placed = 0;
    for (const car of cars) {
      if (!this.designs.has(car.design) || placed >= this.capacity) continue;
      // Measured from the eye itself, so a camera pulled up and back sees the
      // street drop to silhouettes as it should; past `cullFromM`, nothing.
      const distance = Math.hypot(car.x - eye.x, car.z - eye.z, eye.y - 0.7);
      if (distance > this.cullFromM) continue;
      this.turn.setFromAxisAngle(this.up, car.yaw);
      this.where.set(car.x, 0, car.z);
      this.size.set(car.design.dims.widthM * 1.25, 1, car.design.dims.lengthM * 1.12);
      this.shadow.setMatrixAt(placed, this.matrix.compose(this.where, this.turn, this.size));
      placed += 1;
      if (distance < this.nearFromM && nearReady(car.design)) {
        this.near.push(car);
        continue;
      }
      const level: Level = distance < this.farFromM ? 'mid' : 'far';
      this.matrix.compose(this.where, this.turn, this.one);
      const look = makerLook(car.design.maker);
      this.colour.set(look.paints[car.paint % look.paints.length]?.hex ?? '#888888');
      for (const [surface, layer] of this.layers) {
        const geometry = layer.ids.get(car.design)?.[level];
        if (geometry === undefined) continue;
        const instance = this.claim(layer, geometry);
        layer.mesh.setMatrixAt(instance, this.matrix);
        if (surface === 'paint') layer.mesh.setColorAt(instance, this.colour);
      }
    }
    for (const layer of this.layers.values()) {
      for (let i = layer.used; i < layer.instances.length; i += 1) {
        const instance = layer.instances[i];
        if (instance !== undefined) layer.mesh.setVisibleAt(instance, false);
      }
    }
    this.shadow.count = placed;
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

  /** Draw calls this field costs now: one per surface with a car in it, plus the shadows. */
  drawCalls(): number {
    let calls = 1;
    for (const layer of this.layers.values()) if (layer.used > 0) calls += 1;
    return calls;
  }

  dispose(): void {
    for (const layer of this.layers.values()) layer.mesh.dispose();
    this.shadow.geometry.dispose();
    for (const material of Object.values(this.materials)) material.dispose();
    this.group.removeFromParent();
  }
}

/**
 * A test street for the showroom and the tests, on Lane 21's commercial
 * road (one lane each way, a parking lane at each kerb): parked cars square
 * in evenly spaced bays, a moderate stream in each lane. A shot of the
 * field, not the game's density, which is Lane 12's.
 */
export function sampleStreet(designs: readonly VehicleDesign[], count: number): TrafficCar[] {
  const cars: TrafficCar[] = [];
  const lanes: readonly { x: number; yaw: number; gap: number; parked: boolean }[] = [
    { x: -4.6, yaw: Math.PI, gap: 6.0, parked: true },
    { x: -1.7, yaw: Math.PI, gap: 17, parked: false },
    { x: 1.7, yaw: 0, gap: 19, parked: false },
    { x: 4.6, yaw: 0, gap: 6.0, parked: true },
  ];
  let n = 0;
  let row = 0;
  while (n < count) {
    for (const lane of lanes) {
      if (n >= count) break;
      const design = designs[(n * 5 + row) % designs.length];
      if (design === undefined) break;
      // Parked cars sit square in evenly spaced bays (the founder's neat
      // street); moving cars are staggered so no two line up abreast.
      const jitter = lane.parked ? 0 : ((n * 7919) % 13) / 13;
      const z = 8 + row * lane.gap + jitter * lane.gap * 0.6 + (lane.parked ? 0 : 3);
      cars.push({ design, x: lane.x, z, yaw: lane.yaw, paint: (n * 3 + row) % 6 });
      n += 1;
    }
    row += 1;
  }
  return cars;
}
