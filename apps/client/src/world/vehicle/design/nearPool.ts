/**
 * The traffic beside the camera, drawn whole.
 *
 * A car inside 14 m leaves the instanced field and is drawn as its full
 * near model: wheels that turn and steer, its own lamps, its interior seen
 * through the glass. Building a near model takes a quarter of a second, so
 * each model is built once, in idle time, and every car of that model is a
 * clone sharing its geometry with its own materials (its own paint, its own
 * lamps). Until a model is built its cars simply stay in the field.
 */

import { Group, type Material, Mesh, type Object3D } from 'three';
import { makerLook, vehicleMakerById, type VehicleDesign } from '@roomate/content';
import { buildVehicle, type BuiltVehicle } from './build.ts';
import { inlayColour } from './identity/badge.ts';
import { type LampState, setVehicleLamps } from './lights.ts';
import { type Slot, vehicleMaterials, type VehicleMaterials } from './materials.ts';
import { fleetNumber } from './textures.ts';
import type { TrafficCar } from './traffic.ts';

interface Wheel {
  readonly steer: Object3D;
  readonly spin: Object3D;
  /** -1 for a wheel turned to face the car's right: it rolls the other way. */
  readonly facing: 1 | -1;
  readonly steers: boolean;
}

interface Instance {
  readonly root: Group;
  readonly materials: VehicleMaterials;
  readonly wheels: readonly Wheel[];
  paint: number;
}

/** Find a clone's wheel rigs by the names `buildVehicle` gives them. */
function wheelsOf(root: Object3D, built: BuiltVehicle): Wheel[] {
  return built.anchors.wheels.flatMap((anchor) => {
    const rig = root.getObjectByName(`wheel-${anchor.id}`);
    const steer = rig?.children[0];
    const turn = steer?.children[0];
    const spin = turn?.children.find((c) => c instanceof Group);
    if (steer === undefined || spin === undefined) return [];
    return [{ steer, spin, facing: anchor.at[0] > 0 ? 1 : -1, steers: anchor.steers } as Wheel];
  });
}

export class NearPool {
  readonly group = new Group();
  private readonly prototypes = new Map<VehicleDesign, BuiltVehicle>();
  private readonly instances = new Map<VehicleDesign, Instance[]>();
  private readonly queue: VehicleDesign[];
  private lamps: LampState = {
    lights: false,
    brake: false,
    indicator: 'none',
    blinkOn: false,
    reverse: false,
  };

  constructor(designs: readonly VehicleDesign[]) {
    this.queue = [...designs];
  }

  /** Whether a model's whole car is ready to stand in for the field's. */
  readonly ready = (design: VehicleDesign): boolean => this.prototypes.has(design);

  /** Build the next model still waiting. Call when the frame has time to spare. */
  buildNext(): boolean {
    const design = this.queue.shift();
    if (design === undefined) return false;
    this.prototypes.set(design, buildVehicle(design, { detail: 'near' }));
    return true;
  }

  setLamps(lamps: LampState): void {
    this.lamps = lamps;
    for (const list of this.instances.values()) {
      for (const instance of list)
        setVehicleLamps({ materials: instance.materials, detail: 'near' }, lamps);
    }
  }

  private instance(design: VehicleDesign, index: number, paint: number): Instance | null {
    const prototype = this.prototypes.get(design);
    if (prototype === undefined) return null;
    let list = this.instances.get(design);
    if (list === undefined) {
      list = [];
      this.instances.set(design, list);
    }
    const existing = list[index];
    if (existing !== undefined && existing.paint === paint) return existing;
    const look = makerLook(design.maker);
    const bible = vehicleMakerById(design.maker);
    const choice = look.paints[paint % look.paints.length] ?? look.paints[0];
    if (choice === undefined || bible === undefined) return null;
    const materials = vehicleMaterials(
      look,
      choice,
      'near',
      fleetNumber(`${design.id}-${index}`),
      inlayColour(bible),
    );
    const root = prototype.group.clone(true);
    root.traverse((o) => {
      // Each surface gets this car's own material; the shadow card keeps the shared one.
      if (o instanceof Mesh && o.name in materials) {
        (o as Mesh).material = materials[o.name as Slot] as Material;
      }
    });
    setVehicleLamps({ materials, detail: 'near' }, this.lamps);
    const made: Instance = { root, materials, wheels: wheelsOf(root, prototype), paint };
    if (existing !== undefined) existing.root.removeFromParent();
    list[index] = made;
    this.group.add(root);
    return made;
  }

  /** Draw these cars whole and hide every other instance. */
  update(cars: readonly TrafficCar[]): void {
    const used = new Map<VehicleDesign, number>();
    for (const list of this.instances.values()) for (const i of list) i.root.visible = false;
    for (const car of cars) {
      const index = used.get(car.design) ?? 0;
      used.set(car.design, index + 1);
      const made = this.instance(car.design, index, car.paint);
      if (made === null) continue;
      made.root.visible = true;
      made.root.position.set(car.x, 0, car.z);
      made.root.rotation.y = car.yaw;
      for (const wheel of made.wheels) {
        wheel.spin.rotation.x = (car.spin ?? 0) * wheel.facing;
        if (wheel.steers) wheel.steer.rotation.y = car.steer ?? 0;
      }
    }
  }

  dispose(): void {
    for (const built of this.prototypes.values()) {
      built.group.traverse((o) => {
        if (o instanceof Mesh) (o as Mesh).geometry.dispose();
      });
    }
    this.group.removeFromParent();
  }
}
