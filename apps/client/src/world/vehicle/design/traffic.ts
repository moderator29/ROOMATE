/**
 * Traffic at distance: every designed vehicle at its middle and far levels,
 * batched, so a street of fifty cars of every model costs three draw calls.
 *
 * Each model is built once per level and baked: its wheels, lamps and trim
 * are frozen into two merged surfaces — the paint (one colour per car, from
 * its maker's range) and everything else (glass, trim, wheels and every
 * lamp, each vertex carrying its own colour, finish and glow). A car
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
  MeshPhysicalMaterial,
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

type Surface = 'paint' | 'body';
const SURFACES: readonly Surface[] = ['paint', 'body'];

/** Which of the lamp glows a lamp slot takes, in the body's one material. */
const LAMP_OF: Partial<Readonly<Record<Slot, Lamp>>> = {
  head: 'front',
  drl: 'front',
  tail: 'rear',
  brake: 'rear',
  reverse: 'rear',
  sign: 'sign',
};
type Lamp = 'front' | 'rear' | 'sign';
const LAMP_INDEX: Readonly<Record<Lamp, number>> = { front: 0, rear: 1, sign: 2 };
/** A lamp's unlit lens and the colour it glows. */
const LAMP_LOOK: Readonly<Record<Lamp, { readonly base: string; readonly glow: string }>> = {
  front: { base: '#eef2ff', glow: '#f4f6ff' },
  rear: { base: '#5a0a0c', glow: '#ff1622' },
  sign: { base: '#f3e2b0', glow: '#ffc94a' },
};
const GLASS = { base: '#25313a', metalness: 0.65, roughness: 0.07 };
/** Slots the field never draws: inner lenses, the cabin's lining, the near car's own shadow. */
const SKIPPED: ReadonlySet<string> = new Set(['lens', 'shadow', 'headliner']);

/**
 * Everything but the paint in one material: each vertex carries its own
 * colour, metalness and roughness, and a lamp's vertices their glow and
 * which lamp they are, so the glass, the trim, the wheels and every lamp
 * are one draw. `lamps` holds the front, rear and sign glow, set by
 * `setLamps`.
 */
function bodyMaterial(lamps: { value: Vector3 }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLamps = lamps;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 finish;
attribute vec3 glow;
attribute float lamp;
uniform vec3 uLamps;
varying vec2 vFinish;
varying vec3 vGlow;`,
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
vFinish = finish;
float lampGlow = lamp < -0.5 ? 0.0 : lamp < 0.5 ? uLamps.x : lamp < 1.5 ? uLamps.y : uLamps.z;
vGlow = glow * lampGlow;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vFinish;
varying vec3 vGlow;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = vFinish.y;`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = vFinish.x;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += vGlow;`,
      );
  };
  material.customProgramCacheKey = () => 'traffic-body';
  return material;
}

/** The shared materials of the whole field: two, whatever the street. */
function fieldMaterials(lamps: { value: Vector3 }): Readonly<Record<Surface, Material>> {
  return {
    // A clear coat even at the middle distance: one material for the whole
    // street, so its cost is paid once (Lane 9's critique, "a clear coat").
    paint: new MeshPhysicalMaterial({
      color: '#ffffff',
      metalness: 0.45,
      roughness: 0.3,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
    }),
    body: bodyMaterial(lamps),
  };
}

/** Fills one attribute of `count` vertices with the same value. */
function constant(count: number, value: readonly number[]): Float32BufferAttribute {
  const data = new Float32Array(count * value.length);
  for (let i = 0; i < count; i += 1) data.set(value, i * value.length);
  return new Float32BufferAttribute(data, value.length);
}

/** A model's surfaces at one level, baked into model space. */
function bake(design: VehicleDesign, detail: Detail): Map<Surface, BufferGeometry> {
  const car = buildVehicle(design, { detail });
  car.group.updateMatrixWorld(true);
  const parts = new Map<Surface, BufferGeometry[]>();
  const colour = new Color();
  const glow = new Color();
  car.group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const mesh = o as Mesh;
    const slot = mesh.name;
    if (SKIPPED.has(slot)) return;
    const surface: Surface = slot === 'paint' ? 'paint' : 'body';
    const source = mesh.geometry;
    const g = (source.index === null ? source.clone() : source.toNonIndexed()).applyMatrix4(
      mesh.matrixWorld,
    );
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    }
    if (surface === 'body') {
      // Everything else keeps its own colour and finish, carried in the vertices.
      const n = g.getAttribute('position').count;
      const lamp = slot in LAMP_OF ? LAMP_OF[slot as Slot] : undefined;
      const material = mesh.material as Material & {
        color?: Color;
        metalness?: number;
        roughness?: number;
      };
      let finish = [material.metalness ?? 0.35, material.roughness ?? 0.55];
      glow.setRGB(0, 0, 0);
      if (lamp !== undefined) {
        colour.set(LAMP_LOOK[lamp].base);
        glow.set(LAMP_LOOK[lamp].glow);
        finish = [0, 0.3];
      } else if (slot === 'glass') {
        colour.set(GLASS.base);
        finish = [GLASS.metalness, GLASS.roughness];
      } else {
        colour.copy(material.color ?? colour.set('#202022'));
      }
      g.setAttribute('color', constant(n, [colour.r, colour.g, colour.b]));
      g.setAttribute('finish', constant(n, finish));
      g.setAttribute('glow', constant(n, [glow.r, glow.g, glow.b]));
      g.setAttribute('lamp', constant(n, [lamp === undefined ? -1 : LAMP_INDEX[lamp]]));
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
 * The street's traffic at the middle and far distance, in three draw calls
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
  /** The front, rear and sign glow of every car in the field. */
  private readonly lamps = { value: new Vector3(LAMP_GLOW.drl.off * 0.4, LAMP_GLOW.tail.off, 0.3) };
  private readonly materials = fieldMaterials(this.lamps);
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
      // An empty layer is not drawn at all, so a street with no car in the
      // field costs nothing.
      layer.mesh.visible = layer.used > 0;
    }
    this.shadow.count = placed;
    this.shadow.visible = placed > 0;
    this.shadow.instanceMatrix.needsUpdate = true;
  }

  /** Every car's lamps at once: headlamps after dark, brake lamps in a queue. */
  setLamps(state: TrafficLamps): void {
    this.lamps.value.x = state.lights ? LAMP_GLOW.head.on : LAMP_GLOW.drl.off * 0.4;
    this.lamps.value.y = state.brake
      ? LAMP_GLOW.brake.on
      : state.lights
        ? LAMP_GLOW.tail.on
        : LAMP_GLOW.tail.off;
  }

  /** Draw calls this field costs now: one per surface with a car in it, plus the shadows. */
  drawCalls(): number {
    let calls = this.shadow.visible ? 1 : 0;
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
