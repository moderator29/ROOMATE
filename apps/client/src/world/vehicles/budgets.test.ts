import { describe, expect, it } from 'vitest';
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import {
  COLLECTION_DRAW,
  COLLECTION_MODELS,
  VEHICLE_BUDGETS,
  type CollectionModel,
} from '@roomate/content';
import { measureVehicle } from './build/tree.ts';
import { seatFrameOf, worldOf } from './seat.ts';
import { AT_REST, adoptVehicle, buildStandIn, leanFor, poseVehicle } from './vehicle.ts';

/**
 * Lane 23's table, `packages/content/src/perf/vehicleBudgets.ts`. The near
 * tier is its LOD 0.
 */
const BUDGET = {
  car: { hero: VEHICLE_BUDGETS.car.levels.hero, near: VEHICLE_BUDGETS.car.levels.lod0 },
  motorcycle: {
    hero: VEHICLE_BUDGETS.motorcycle.levels.hero,
    near: VEHICLE_BUDGETS.motorcycle.levels.lod0,
  },
  scooter: {
    hero: VEHICLE_BUDGETS.scooter.levels.hero,
    near: VEHICLE_BUDGETS.scooter.levels.lod0,
  },
} as const;

/**
 * The lamp slots are two tiny unlit materials on top of the surface ones,
 * so that a brake lamp can brighten on its own. Lane 23 is asked whether
 * they count against its material figure; until it answers they are
 * counted apart, and the surface materials are held to the budget.
 */
const LAMP_SLOTS = 2;

function modelOf(form: CollectionModel['form']): CollectionModel {
  const found = COLLECTION_MODELS.find((model) => model.form === form);
  if (found === undefined) throw new Error(`No ${form} in the collection`);
  return found;
}

describe('the stand-in models', () => {
  for (const model of COLLECTION_MODELS) {
    for (const tier of ['hero', 'near'] as const) {
      it(`${model.id} at ${tier} is inside its triangle budget`, () => {
        const cost = measureVehicle(buildStandIn(model, { tier }));
        const budget = BUDGET[model.form][tier];
        expect(cost.triangles).toBeLessThanOrEqual(budget.triangles);
        expect(cost.triangles).toBeGreaterThan(1500);
        expect(cost.materials - LAMP_SLOTS).toBeLessThanOrEqual(budget.materials);
        expect(cost.drawCalls).toBeLessThanOrEqual(14);
      });
    }

    it(`${model.id} stands on the road, at the size its record says`, () => {
      const vehicle = buildStandIn(model, { tier: 'hero' });
      poseVehicle(vehicle, { ...AT_REST, parked: false });
      vehicle.root.updateMatrixWorld(true);
      for (const wheel of vehicle.wheels) {
        const box = new Box3().setFromObject(wheel.spin);
        expect(Math.abs(box.min.y), `${model.id} tyre to road`).toBeLessThan(0.005);
      }
      if (vehicle.stand !== null) vehicle.stand.visible = false;
      const box = new Box3().setFromObject(vehicle.root);
      const length = box.max.z - box.min.z;
      const width = box.max.x - box.min.x;
      expect(Math.abs(length / model.size.length - 1), `${model.id} length`).toBeLessThan(0.05);
      expect(width, `${model.id} width`).toBeLessThanOrEqual(model.size.width * 1.2);
      expect(box.max.y, `${model.id} height`).toBeLessThanOrEqual(model.size.height * 1.12);
      /* The pivot is under the middle of the body's length (contract §1). */
      expect(Math.abs((box.max.z + box.min.z) / 2)).toBeLessThan(0.12);
    });

    it(`${model.id} names its nodes as the contract does`, () => {
      const vehicle = buildStandIn(model, { tier: 'near' });
      const wanted =
        model.form === 'car'
          ? ['wheel-front-left', 'wheel-front-right', 'wheel-rear-left', 'wheel-rear-right']
          : ['wheel-front', 'wheel-rear', 'steer'];
      for (const name of ['body', ...wanted]) {
        expect(vehicle.root.getObjectByName(name), `${model.id} ${name}`).toBeDefined();
      }
    });
  }
});

describe('posing', () => {
  it('rolls every wheel forward, whichever way round it is hung', () => {
    const car = buildStandIn(modelOf('car'), { tier: 'near' });
    poseVehicle(car, { ...AT_REST, rolledM: 0.2 });
    car.root.updateMatrixWorld(true);
    for (const wheel of car.wheels) {
      /* The top of a wheel rolling forward moves towards the nose. */
      const top = new Object3D();
      top.position.set(0, wheel.radius, 0);
      wheel.spin.add(top);
      top.updateWorldMatrix(true, false);
      expect(top.matrixWorld.elements[14]).toBeGreaterThan(wheel.node.position.z);
    }
  });

  it('steers a car at the front hubs and a two-wheeler at the fork', () => {
    const car = buildStandIn(modelOf('car'), { tier: 'near' });
    poseVehicle(car, { ...AT_REST, steer: -0.3 });
    for (const wheel of car.wheels) {
      expect(wheel.node.rotation.y - wheel.restYaw).toBeCloseTo(wheel.front ? 0.3 : 0);
    }
    const bike = buildStandIn(modelOf('motorcycle'), { tier: 'near' });
    poseVehicle(bike, { ...AT_REST, steer: -0.3 });
    expect(bike.fork?.rotation.y).toBeCloseTo(0.3);
  });

  it('leans a ridden two-wheeler into the turn and rests a parked one on its stand', () => {
    const bike = buildStandIn(modelOf('motorcycle'), { tier: 'near' });
    poseVehicle(bike, AT_REST);
    expect(bike.chassis.rotation.z).toBeCloseTo(-COLLECTION_DRAW.standLean);
    expect(bike.stand?.visible).toBe(true);
    const left = leanFor(-0.3, 10, 25);
    expect(left).toBeGreaterThan(0);
    expect(leanFor(-0.3, 0, 25)).toBeCloseTo(0);
    expect(Math.abs(leanFor(-2, 25, 25))).toBeLessThanOrEqual(COLLECTION_DRAW.leanMax);
    poseVehicle(bike, { ...AT_REST, parked: false, lean: left });
    expect(bike.chassis.rotation.z).toBeCloseTo(-left);
    expect(bike.stand?.visible).toBe(false);
    const car = buildStandIn(modelOf('car'), { tier: 'near' });
    poseVehicle(car, { ...AT_REST, parked: false, lean: 0.4 });
    expect(car.chassis.rotation.z).toBeCloseTo(0);
  });
});

describe('the seat', () => {
  it("is the model's own anchor, turned with the vehicle", () => {
    const bike = modelOf('motorcycle');
    const ahead = seatFrameOf(bike, { x: 10, z: 5, facing: 0 });
    expect(ahead.origin.x).toBeCloseTo(10 + bike.anchors.seatDriver.x);
    expect(ahead.origin.z).toBeCloseTo(5 + bike.anchors.seatDriver.z);
    expect(ahead.origin.y).toBeCloseTo(bike.anchors.seatDriver.y - COLLECTION_DRAW.rigUnderSeatM);
    /* Facing -X: what was behind the middle is now to +X of it. */
    const turned = worldOf({ x: 0, y: 0, z: -1 }, { x: 0, z: 0, facing: -Math.PI / 2 });
    expect(turned.x).toBeCloseTo(1);
    expect(turned.z).toBeCloseTo(0);
    /* The driver's side is +X at facing 0, as the sim's door is. */
    const car = modelOf('car');
    expect(seatFrameOf(car, { x: 0, z: 0, facing: 0 }).origin.x).toBeGreaterThan(0);
  });
});

describe('adopting a sourced mesh', () => {
  function sourced(names: readonly string[]): Group {
    const scene = new Group();
    const paint = new MeshStandardMaterial({ name: 'paint' });
    const body = new Mesh(new BoxGeometry(1, 1, 1), paint);
    body.name = 'body';
    scene.add(body);
    for (const name of names) {
      const hub = new Group();
      hub.name = name;
      if (name.startsWith('wheel')) {
        const tyre = new Mesh(
          new BoxGeometry(0.2, 0.6, 0.6),
          new MeshStandardMaterial({ name: 'rubber' }),
        );
        tyre.name = 'tyre';
        hub.add(tyre);
      }
      scene.add(hub);
    }
    return scene;
  }

  it('finds wheels and the steering group by name and repaints the paint', () => {
    const model = modelOf('motorcycle');
    const { vehicle, report } = adoptVehicle(
      sourced(['wheel-front', 'wheel-rear', 'steer']),
      model,
      {
        tier: 'hero',
        paint: '#123456',
      },
    );
    expect(report.missing).toEqual([]);
    expect(vehicle.wheels).toHaveLength(2);
    expect(vehicle.fork?.name).toBe('steer');
    const body = vehicle.root.getObjectByName('body');
    expect(body instanceof Mesh && body.material).toBe(vehicle.paint);
    expect(vehicle.paint.color.getHexString()).toBe('123456');
    /* The tyre went under the spinning group, and posing turns it. */
    poseVehicle(vehicle, { ...AT_REST, rolledM: 0.3 });
    expect(vehicle.wheels[0]?.spin.getObjectByName('tyre')).toBeDefined();
    expect(vehicle.wheels[0]?.spin.rotation.x).toBeGreaterThan(0);
  });

  it('says what a mesh is missing instead of guessing', () => {
    const scene = sourced(['wheel-front-left', 'wheel-front-right']);
    const body = scene.getObjectByName('body');
    if (body instanceof Mesh) body.material = new MeshStandardMaterial({ name: 'red' });
    const { report } = adoptVehicle(scene, modelOf('car'), { tier: 'hero' });
    expect(report.missing).toEqual(['material:paint', 'wheel-rear-left', 'wheel-rear-right']);
  });

  it('hangs one wheel prototype on every empty hub', () => {
    const scene = sourced([]);
    const proto = new Mesh(
      new BoxGeometry(0.2, 0.6, 0.6),
      new MeshStandardMaterial({ name: 'rubber' }),
    );
    proto.name = 'wheel-proto';
    scene.add(proto);
    for (const name of ['wheel-front', 'wheel-rear', 'steer']) {
      const hub = new Group();
      hub.name = name;
      scene.add(hub);
    }
    const { vehicle, report } = adoptVehicle(scene, modelOf('scooter'), { tier: 'near' });
    expect(report.missing).toEqual([]);
    for (const wheel of vehicle.wheels) expect(wheel.spin.children).toHaveLength(1);
  });
});
