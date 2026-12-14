/**
 * The one place a hero vehicle is made, whoever modelled it.
 *
 * `docs/design/VEHICLE-CONTRACT-LANE30.md` §9a, the swap-in seam. A model's
 * `source` says where its mesh comes from; everything that comes out of here
 * is the same `BuiltVehicle`, and `poseVehicle` is the only way anything
 * outside moves its parts. The street, the showroom and the raccoon are
 * written against this file and never against a builder or a glb.
 */

import { Group, Mesh, type Material, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { COLLECTION_DRAW, collectionModel, type CollectionModel } from '@roomate/content';
import { buildCar } from './build/car.ts';
import { buildScooter } from './build/scooter.ts';
import { buildSuperbike } from './build/superbike.ts';
import {
  SLOT_MATERIALS,
  assemble,
  paintMaterial,
  setBraking,
  tailMaterial,
  type BuiltVehicle,
  type VehicleTier,
  type WheelNode,
} from './build/tree.ts';

export interface BuildOptions {
  readonly tier: VehicleTier;
  /** The paint, as a colour. The model's first paint when left out. */
  readonly paint?: string;
}

function paintOf(model: CollectionModel, options: BuildOptions): string {
  return options.paint ?? model.paints[0]?.colour ?? '#888888';
}

/** Build one of our own stand-in models. */
export function buildStandIn(model: CollectionModel, options: BuildOptions): BuiltVehicle {
  const colour = paintOf(model, options);
  if (model.form === 'car')
    return assemble(model, options.tier, buildCar(model, options.tier), colour);
  if (model.form === 'motorcycle') {
    return assemble(model, options.tier, buildSuperbike(model, options.tier), colour);
  }
  return assemble(model, options.tier, buildScooter(model, options.tier), colour);
}

const CAR_WHEELS = ['wheel-front-left', 'wheel-front-right', 'wheel-rear-left', 'wheel-rear-right'];
const BIKE_WHEELS = ['wheel-front', 'wheel-rear'];

/** What the adopter could not find in a sourced mesh, by name. */
export interface AdoptReport {
  readonly missing: readonly string[];
}

/**
 * Take a loaded scene that follows the contract's node names and make it a
 * `BuiltVehicle`.
 *
 * It finds the wheels, the steering group, the stand and the lamps by name,
 * gives the `paint` material to our own clearcoat and the `glass`, `head`
 * and `tail` materials to our own slots, and leaves every other material as
 * its author made it. Anything it does not find is reported, not guessed.
 */
export function adoptVehicle(
  scene: Object3D,
  model: CollectionModel,
  options: BuildOptions,
): { readonly vehicle: BuiltVehicle; readonly report: AdoptReport } {
  const missing: string[] = [];
  const root = new Group();
  root.name = model.id;
  const chassis = new Group();
  chassis.name = 'chassis';
  root.add(chassis);
  chassis.add(scene);

  const paint = paintMaterial(paintOf(model, options));
  const tail = tailMaterial();
  let painted = false;
  const dress = (material: Material): Material => {
    switch (material.name) {
      case 'paint':
        painted = true;
        return paint;
      case 'glass':
        return SLOT_MATERIALS.glass;
      case 'head':
      case 'drl':
        return SLOT_MATERIALS.head;
      case 'tail':
      case 'brake':
        return tail;
      default:
        return material;
    }
  };
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const material = node.material as Material | Material[];
    node.material = Array.isArray(material) ? material.map(dress) : dress(material);
  });
  if (!painted) missing.push('material:paint');

  const proto = scene.getObjectByName('wheel-proto') ?? null;
  const wheels: WheelNode[] = [];
  const names = model.form === 'car' ? CAR_WHEELS : BIKE_WHEELS;
  for (const name of names) {
    const node = scene.getObjectByName(name);
    if (node === undefined) {
      missing.push(name);
      continue;
    }
    /* Everything under the hub rolls, so it goes into a group that can. */
    const spin = new Group();
    spin.name = `${name}-spin`;
    if (node.children.length === 0 && proto !== null) spin.add(proto.clone(true));
    for (const child of [...node.children]) {
      if (child.name === 'brake') continue;
      spin.add(child);
    }
    node.add(spin);
    const front = name.includes('front');
    wheels.push({
      node,
      spin,
      front,
      radius: front ? model.wheelRadius.front : model.wheelRadius.rear,
      /* A sourced wheel is modelled in place, so it is never hung backwards. */
      handed: 1,
      restYaw: node.rotation.y,
    });
  }
  if (proto !== null) proto.visible = false;

  const fork = model.form === 'car' ? null : (scene.getObjectByName('steer') ?? null);
  if (model.form !== 'car' && fork === null) missing.push('steer');
  const stand = scene.getObjectByName('stand') ?? null;

  return {
    vehicle: {
      model,
      tier: options.tier,
      root,
      chassis,
      wheels,
      fork,
      stand,
      paint,
      tailMesh: null,
      tail,
    },
    report: { missing },
  };
}

const loader = new GLTFLoader();

/** Load an approved glb and adopt it. */
export async function loadVehicle(
  url: string,
  model: CollectionModel,
  options: BuildOptions,
): Promise<{ readonly vehicle: BuiltVehicle; readonly report: AdoptReport }> {
  const gltf = await loader.loadAsync(url);
  return adoptVehicle(gltf.scene, model, options);
}

/**
 * A model, from wherever its `source` says.
 *
 * A stand-in is ready at once. A glb is on its way: the stand-in is handed
 * back so there is never an empty road, and `onReady` is called with the
 * real thing when it has loaded.
 */
export function buildVehicle(
  modelId: string,
  options: BuildOptions,
  onReady?: (vehicle: BuiltVehicle, report: AdoptReport) => void,
): BuiltVehicle {
  const model = collectionModel(modelId);
  if (model === undefined) throw new Error(`No vehicle model: ${modelId}`);
  const standIn = buildStandIn(model, options);
  if (model.source.kind === 'glb' && onReady !== undefined) {
    void loadVehicle(model.source.path, model, options).then(
      ({ vehicle, report }) => {
        onReady(vehicle, report);
      },
      () => {
        /* The file did not arrive. The stand-in stays; nothing is said in
           front of a player about a mesh. */
      },
    );
  }
  return standIn;
}

/** How a vehicle's own parts stand, apart from where the vehicle is. */
export interface VehiclePose {
  /** How far it has rolled, in metres. */
  readonly rolledM: number;
  /** Front wheels or fork, in radians. Left is negative, as the fleet has it. */
  readonly steer: number;
  /** A two-wheeler's lean, in radians. Positive leans to its left. */
  readonly lean: number;
  /** Standing with nobody on it: the stand is down. */
  readonly parked: boolean;
  readonly braking: boolean;
}

export const AT_REST: VehiclePose = {
  rolledM: 0,
  steer: 0,
  lean: 0,
  parked: true,
  braking: false,
};

/** Put a built vehicle's parts where a pose says. */
export function poseVehicle(vehicle: BuiltVehicle, pose: VehiclePose): void {
  for (const wheel of vehicle.wheels) {
    wheel.spin.rotation.x = (wheel.handed * pose.rolledM) / wheel.radius;
    if (wheel.front && vehicle.fork === null) wheel.node.rotation.y = wheel.restYaw - pose.steer;
  }
  if (vehicle.fork !== null) vehicle.fork.rotation.y = -pose.steer;
  const twoWheeled = vehicle.model.form !== 'car';
  const onStand = pose.parked && vehicle.model.form === 'motorcycle';
  const lean = onStand ? COLLECTION_DRAW.standLean : twoWheeled ? pose.lean : 0;
  /* About the road line, so the tyres stay where they touch. */
  vehicle.chassis.rotation.z = -lean;
  if (vehicle.stand !== null) vehicle.stand.visible = pose.parked;
  setBraking(vehicle, pose.braking);
}

/**
 * How far a two-wheeler leans for a steer and a speed.
 *
 * Not a physics model: a bike that stays bolt upright through a corner reads
 * as a toy on a string, and this is the smallest thing that stops it.
 */
export function leanFor(steer: number, speedMps: number, topSpeedMps: number): number {
  const share = Math.min(1, Math.abs(speedMps) / Math.max(0.001, topSpeedMps));
  const eased = Math.sqrt(share);
  return Math.max(
    -COLLECTION_DRAW.leanMax,
    Math.min(COLLECTION_DRAW.leanMax, -steer * 1.6 * eased),
  );
}
