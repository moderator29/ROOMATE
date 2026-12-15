/**
 * The node tree every hero vehicle is, whoever modelled it.
 *
 * `docs/design/VEHICLE-CONTRACT.md` §3 and §4: named nodes, eight material
 * slots. Our own builders return this, and a sourced glTF that passes the
 * intake is loaded into the same shape, so the street, the showroom and the
 * raccoon never know which one they were handed.
 */

import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';
import { COLLECTION_DRAW, type CollectionModel } from '@roomate/content';
import { tint, trianglesOf } from './geo.ts';

const scratch = new Color();
import type { BuiltWheel } from './wheel.ts';

/**
 * How much of a model is built. `hero` is the showroom and the purchase
 * render; `near` is a vehicle the player owns, standing in the road (LOD 0).
 * Traffic is not built here at all: it stays the instanced fleet.
 */
export type VehicleTier = 'hero' | 'near';

export interface WheelNode {
  /** Turns about Y to steer. A two-wheeler's front is steered by its fork. */
  readonly node: Object3D;
  /** Turns about X to roll. */
  readonly spin: Object3D;
  readonly front: boolean;
  readonly radius: number;
  /** -1 for a wheel hung the other way round, so it still rolls forward. */
  readonly handed: 1 | -1;
  /** The wheel's heading before any steer is added. */
  readonly restYaw: number;
}

export interface BuiltVehicle {
  readonly model: CollectionModel;
  readonly tier: VehicleTier;
  /** Model space: contract §2. Move this to place the vehicle. */
  readonly root: Group;
  /** Leans about the road line. The root's only child. */
  readonly chassis: Group;
  readonly wheels: readonly WheelNode[];
  /** The steering assembly of a two-wheeler, or null. */
  readonly fork: Object3D | null;
  /** The stand, shown while parked, or null. */
  readonly stand: Object3D | null;
  readonly paint: MeshPhysicalMaterial;
  /**
   * The tail lamps. A stand-in's are a mesh in the shared `lamps` slot,
   * brightened through its vertex colours; a sourced mesh that kept a `tail`
   * material of its own has that instead.
   */
  readonly tailMesh: Mesh | null;
  readonly tail: MeshBasicMaterial | null;
}

/* The shared slots. One material each for every hero vehicle on screen. */
const GLASS = new MeshStandardMaterial({
  color: '#0c1317',
  transparent: true,
  opacity: 0.58,
  roughness: 0.06,
  metalness: 0.1,
  depthWrite: false,
  side: DoubleSide,
});
const TRIM = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.48,
  metalness: 0.18,
  side: DoubleSide,
});
/*
 * The cabin and the wheels wear the trim slot too. Lane 23's budget allows a
 * near-tier car four materials (`packages/content/src/perf/vehicleBudgets.ts`),
 * and vertex colour already tells leather from rubber from alloy.
 */
const INTERIOR = TRIM;
const WHEEL = TRIM;
/*
 * One slot for every lamp. The main coordinator's ruling: lamps count
 * against Lane 23's material figure, so head and tail share one unlit
 * material and tell themselves apart by vertex colour, which is also how a
 * brake lamp brightens without a material of its own.
 */
const LAMPS = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
const LAMP_HEAD = LAMPS;
const HEAD_COLOUR = '#fff1cf';
const TAIL_COLOUR = '#e0141c';

/** The shared slots, for a loader that dresses a sourced mesh in them. */
export const SLOT_MATERIALS = { glass: GLASS, trim: TRIM, interior: INTERIOR, wheel: WHEEL, head: LAMP_HEAD };

export function tailMaterial(): MeshBasicMaterial {
  const tail = new MeshBasicMaterial({ color: TAIL_COLOUR, side: DoubleSide });
  tail.color.multiplyScalar(COLLECTION_DRAW.tailIdle);
  return tail;
}

const SHARED = [GLASS, TRIM] as const;

/**
 * Give the shared slots something to reflect.
 *
 * Paint and glass are nothing without a sky in them, and the street draws
 * with no environment of its own. Called by whoever mounts a vehicle, with
 * the environment that scene wants.
 */
export function setVehicleEnvironment(texture: Texture | null, intensity = 1): void {
  for (const material of SHARED) {
    material.envMap = texture;
    material.envMapIntensity = intensity;
    material.needsUpdate = true;
  }
  GLASS.envMapIntensity = intensity * 1.6;
  environment.texture = texture;
  environment.intensity = intensity;
  for (const paint of livePaints) {
    paint.envMap = texture;
    paint.envMapIntensity = intensity;
    paint.needsUpdate = true;
  }
}

const environment: { texture: Texture | null; intensity: number } = { texture: null, intensity: 1 };
const livePaints = new Set<MeshPhysicalMaterial>();

export function paintMaterial(colour: string): MeshPhysicalMaterial {
  const paint = new MeshPhysicalMaterial({
    color: colour,
    roughness: 0.4,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: DoubleSide,
  });
  paint.envMap = environment.texture;
  paint.envMapIntensity = environment.intensity;
  livePaints.add(paint);
  return paint;
}

/** The geometry a builder hands over, by slot. */
export interface VehicleParts {
  readonly body: BufferGeometry;
  readonly glass: BufferGeometry | null;
  readonly trim: BufferGeometry;
  readonly interior: BufferGeometry | null;
  readonly lampsHead: BufferGeometry;
  readonly lampsTail: BufferGeometry;
  readonly wheels: readonly {
    readonly name: string;
    readonly built: BuiltWheel;
    readonly at: readonly [number, number, number];
    readonly front: boolean;
    /** Right-hand wheels are the left-hand one turned round. */
    readonly turnedRound: boolean;
    /** Hung from the fork rather than the chassis. */
    readonly onFork: boolean;
  }[];
  readonly fork: {
    /** A point on the steering axis, and how far the axis leans back. */
    readonly pivot: readonly [number, number, number];
    readonly rake: number;
    readonly paint: BufferGeometry | null;
    readonly trim: BufferGeometry;
    readonly lampsHead: BufferGeometry | null;
  } | null;
  readonly stand: BufferGeometry | null;
}

function named(name: string, geometry: BufferGeometry, material: Mesh['material']): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

/** Put a builder's geometry into the contract's node tree. */
export function assemble(
  model: CollectionModel,
  tier: VehicleTier,
  parts: VehicleParts,
  colour: string,
): BuiltVehicle {
  const root = new Group();
  root.name = model.id;
  const chassis = new Group();
  chassis.name = 'chassis';
  root.add(chassis);
  const paint = paintMaterial(colour);
  chassis.add(named('body', parts.body, paint));
  chassis.add(named('trim', parts.trim, TRIM));
  if (parts.interior !== null) chassis.add(named('interior', parts.interior, INTERIOR));
  chassis.add(named('head', tint(parts.lampsHead, HEAD_COLOUR), LAMPS));
  const tailMesh = named('tail', parts.lampsTail, LAMPS);
  chassis.add(tailMesh);

  let fork: Group | null = null;
  if (parts.fork !== null) {
    fork = new Group();
    fork.name = 'steer';
    fork.position.set(...parts.fork.pivot);
    /* Leaned back by the rake, so its own Y is the steering axis. */
    fork.rotation.set(-parts.fork.rake, 0, 0);
    const inner = new Group();
    inner.name = 'steer-parts';
    /* The fork's parts are authored in model space; undo the pivot so they
       sit where they were drawn while the group turns about its axis. */
    inner.rotation.set(parts.fork.rake, 0, 0);
    inner.position.set(...parts.fork.pivot).multiplyScalar(-1);
    inner.position.applyEuler(inner.rotation);
    fork.add(inner);
    if (parts.fork.paint !== null) inner.add(named('steer-body', parts.fork.paint, paint));
    inner.add(named('steer-trim', parts.fork.trim, TRIM));
    if (parts.fork.lampsHead !== null) {
      inner.add(named('steer-head', tint(parts.fork.lampsHead, HEAD_COLOUR), LAMPS));
    }
    chassis.add(fork);
  }

  const wheels: WheelNode[] = [];
  for (const wheel of parts.wheels) {
    const node = new Group();
    node.name = wheel.name;
    node.position.set(...wheel.at);
    if (wheel.turnedRound) node.rotation.y = Math.PI;
    const spin = new Group();
    spin.name = `${wheel.name}-spin`;
    spin.add(named('wheel', wheel.built.wheel, WHEEL));
    node.add(spin);
    if (wheel.built.brake !== null) node.add(named('brake', wheel.built.brake, WHEEL));
    const parent = wheel.onFork && fork !== null ? (fork.children[0] ?? chassis) : chassis;
    parent.add(node);
    wheels.push({
      node,
      spin,
      front: wheel.front,
      radius: wheel.built.radius,
      handed: wheel.turnedRound ? -1 : 1,
      restYaw: node.rotation.y,
    });
  }

  /* Glass last, so everything behind it is already drawn. */
  if (parts.glass !== null) {
    const glass = named('glass', parts.glass, GLASS);
    glass.renderOrder = 2;
    chassis.add(glass);
  }

  let stand: Mesh | null = null;
  if (parts.stand !== null) {
    stand = named('stand', parts.stand, TRIM);
    chassis.add(stand);
  }

  const vehicle: BuiltVehicle = {
    model,
    tier,
    root,
    chassis,
    wheels,
    fork,
    stand,
    paint,
    tailMesh,
    tail: null,
  };
  setBraking(vehicle, false);
  return vehicle;
}

/** Repaint a built vehicle. Contract §8: the showroom's paint swap. */
export function setPaint(vehicle: BuiltVehicle, colour: string): void {
  vehicle.paint.color.set(colour);
}

/** Brake lamps on or off. */
export function setBraking(vehicle: BuiltVehicle, braking: boolean): void {
  const level = braking ? COLLECTION_DRAW.tailBraking : COLLECTION_DRAW.tailIdle;
  if (vehicle.tail !== null) vehicle.tail.color.set(TAIL_COLOUR).multiplyScalar(level);
  if (vehicle.tailMesh === null) return;
  const geometry = vehicle.tailMesh.geometry;
  if (geometry.userData['tailLevel'] === level) return;
  geometry.userData['tailLevel'] = level;
  scratch.set(TAIL_COLOUR).multiplyScalar(level);
  const count = geometry.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colours[i * 3] = scratch.r;
    colours[i * 3 + 1] = scratch.g;
    colours[i * 3 + 2] = scratch.b;
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
}

/** Free what a built vehicle holds. Shared materials are left alone. */
export function disposeVehicle(vehicle: BuiltVehicle): void {
  vehicle.root.traverse((node) => {
    if (node instanceof Mesh) (node.geometry as BufferGeometry).dispose();
  });
  livePaints.delete(vehicle.paint);
  vehicle.paint.dispose();
  vehicle.tail?.dispose();
}

export interface VehicleCost {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
}

/** What a built vehicle costs to draw. Lane 23's budgets are held to this. */
export function measureVehicle(vehicle: BuiltVehicle): VehicleCost {
  let triangles = 0;
  let drawCalls = 0;
  const materials = new Set<unknown>();
  vehicle.root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    triangles += trianglesOf(node.geometry as BufferGeometry);
    drawCalls += 1;
    materials.add(node.material);
  });
  return { triangles, drawCalls, materials: materials.size };
}
