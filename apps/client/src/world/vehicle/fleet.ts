/**
 * Every vehicle on a street, in five draws.
 *
 * Bodies, glass, lenses and wheels are each one `BatchedMesh` holding every
 * kind's geometry, and the shadows under them are one instanced quad. A
 * vehicle is a slot: an instance in each batch, pointed at its kind's near
 * or far shell by distance, painted by the batch colour, its lamps lit by
 * the same. A street of forty moving cars and a hundred parked ones is five
 * draw calls whatever the mix of kinds, and a slot that changes from a van
 * to a scooter changes two numbers.
 *
 * Geometry is built the first time a kind is seen, one kind a frame, so a
 * street does not stall while its whole catalogue is lofted at once. A kind
 * still waiting is not drawn for those few frames.
 */

import {
  BatchedMesh,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  Vector4,
  type Material,
  type Texture,
} from 'three';
import {
  VEHICLE_FINISH,
  VEHICLE_LOOK,
  VEHICLE_MODELS,
  VEHICLE_OCCUPANTS,
  vehicleKind,
  vehicleShape,
  type VehicleKindId,
} from '@roomate/content';
import type { BuiltVehicle, WheelMount } from './geometry/carBody.ts';
import { vehicleGeometry } from './geometry/catalog.ts';
import { carWheel, spokedWheel } from './geometry/wheel.ts';
import type { DrawnVehicle, VehicleLamps } from './drawn.ts';
import {
  bodyMaterial,
  glassMaterial,
  lampMaterial,
  shadowMaterial,
  wheelMaterial,
} from './materials.ts';
import { loadStreetCars, ModelLayer } from './modelLayer.ts';
import { occupantHead, occupantTorso } from './geometry/driver.ts';
import { VehicleMarks } from './marks.ts';
import { VehicleGlow } from './glow.ts';

/** Most wheels any kind has. */
const WHEELS_PER_SLOT = 4;

type Lod = 'near' | 'far';

/** A geometry with nothing in it, so an instance can exist before its kind does. */
function emptyGeometry(extra: 'paint' | 'lamp' | null, colour: boolean): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  geometry.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  if (colour)
    geometry.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  if (extra !== null) geometry.setAttribute(extra, new Float32BufferAttribute([0, 0, 0], 1));
  geometry.setIndex([0, 1, 2]);
  return geometry;
}

/** One batch, and the room it has left, grown when a kind will not fit. */
class Batch {
  readonly mesh: BatchedMesh;
  private vertices = 0;
  private indices = 0;
  private reservedVertices: number;
  private reservedIndices: number;
  readonly empty: number;

  constructor(instances: number, material: Material, placeholder: BufferGeometry, opaque: boolean) {
    this.reservedVertices = 60_000;
    this.reservedIndices = 180_000;
    this.mesh = new BatchedMesh(instances, this.reservedVertices, this.reservedIndices, material);
    this.mesh.sortObjects = !opaque;
    this.mesh.frustumCulled = false;
    this.empty = this.add(placeholder);
  }

  add(geometry: BufferGeometry): number {
    const vertices = geometry.getAttribute('position').count;
    const indices = geometry.index?.count ?? 0;
    if (
      this.vertices + vertices > this.reservedVertices ||
      this.indices + indices > this.reservedIndices
    ) {
      this.reservedVertices = Math.max(this.reservedVertices * 2, this.vertices + vertices);
      this.reservedIndices = Math.max(this.reservedIndices * 2, this.indices + indices);
      this.mesh.setGeometrySize(this.reservedVertices, this.reservedIndices);
    }
    this.vertices += vertices;
    this.indices += indices;
    return this.mesh.addGeometry(geometry);
  }
}

interface KindIds {
  readonly body: Readonly<Record<Lod, number>>;
  readonly glass: Readonly<Record<Lod, number>> | null;
  readonly lamps: Readonly<Record<Lod, number>> | null;
  readonly wheels: readonly WheelMount[];
  readonly spoked: boolean;
  readonly rim: Color;
  readonly length: number;
  readonly width: number;
}

const position = new Vector3();
const turn = new Quaternion();
const unitScale = new Vector3(1, 1, 1);
const vehicleMatrix = new Matrix4();
const wheelLocal = new Matrix4();
const wheelPart = new Matrix4();
const wheelMatrix = new Matrix4();
const shadowMatrix = new Matrix4();
const paint = new Color();
const lampState = new Vector4();
const shadowScale = new Vector3();
const Y_AXIS = new Vector3(0, 1, 0);
const X_AXIS = new Vector3(1, 0, 0);
const riderLocal = new Matrix4();
const riderMatrix = new Matrix4();
const riderTint = new Color();
const OCC = VEHICLE_OCCUPANTS;
const ZERO = new Matrix4().makeScale(0, 0, 0);

/** A seat a rider can be in, in the vehicle's own frame: the hip. */
interface RiderSeat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A small, stable hash of a vehicle's seed and a seat's index, 0 to 99. */
function roll(seed: number, seat: number, salt: number): number {
  let h = Math.imul(seed ^ (seat * 374_761_393) ^ (salt * 668_265_263), 2_246_822_519);
  h ^= h >>> 13;
  h = Math.imul(h, 3_266_489_917);
  h ^= h >>> 16;
  return (h >>> 0) % 100;
}

export interface FleetViewer {
  readonly x: number;
  readonly z: number;
}

export class VehicleFleet {
  readonly object = new Group();
  private readonly body: Batch;
  private readonly glass: Batch;
  private readonly lamps: Batch;
  private readonly wheels: Batch;
  private readonly shadows: InstancedMesh;
  /**
   * The raccoons in the moving traffic: a head and a pair of shoulders for
   * each, `VEHICLE_OCCUPANTS.maxPerVehicle` places per slot.
   */
  private readonly heads: InstancedMesh;
  private readonly torsos: InstancedMesh;
  private readonly riderSeats = new Map<VehicleKindId, readonly RiderSeat[]>();
  /** Plates, badges and liveries: one instanced quad for the whole street. */
  private readonly marks: VehicleMarks;
  /** The light the lamps throw on the road, one instanced quad pair a vehicle. */
  private readonly glow: VehicleGlow;
  private readonly kinds = new Map<VehicleKindId, KindIds>();
  private readonly waiting = new Set<VehicleKindId>();
  private readonly wheelIds: Readonly<Record<'near' | 'far' | 'spoked', number>>;
  private readonly slots: {
    readonly body: number;
    readonly glass: number;
    readonly lamps: number;
    readonly wheels: readonly number[];
  }[] = [];
  private readonly materials: readonly Material[];
  /** The real modelled cars, once their file has streamed in. */
  private models: ModelLayer | null = null;
  private environment: Texture | null = null;
  private disposed = false;
  /** The share of the full detail distance this device draws near shells to. */
  detail = 1;

  constructor(readonly capacity: number) {
    const body = bodyMaterial();
    const glass = glassMaterial();
    const lamps = lampMaterial();
    const wheel = wheelMaterial();
    const shadow = shadowMaterial();
    const fur = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    const top = new MeshStandardMaterial({ roughness: 0.85 });
    this.materials = [body, glass, lamps, wheel, shadow, fur, top];
    const places = capacity * OCC.maxPerVehicle;
    this.heads = new InstancedMesh(occupantHead(), fur, places);
    this.torsos = new InstancedMesh(occupantTorso(), top, places);
    for (const mesh of [this.heads, this.torsos]) {
      mesh.frustumCulled = false;
      for (let i = 0; i < places; i += 1) mesh.setMatrixAt(i, ZERO);
      mesh.setColorAt(0, riderTint.set('#ffffff'));
    }
    this.marks = new VehicleMarks(capacity);
    this.glow = new VehicleGlow(capacity);
    this.body = new Batch(capacity, body, emptyGeometry('paint', true), true);
    this.glass = new Batch(capacity, glass, emptyGeometry(null, false), false);
    this.lamps = new Batch(capacity, lamps, emptyGeometry('lamp', true), true);
    this.wheels = new Batch(capacity * WHEELS_PER_SLOT, wheel, emptyGeometry('paint', true), true);
    this.wheelIds = {
      near: this.wheels.add(carWheel('near')),
      far: this.wheels.add(carWheel('far')),
      spoked: this.wheels.add(spokedWheel()),
    };
    const pad = new PlaneGeometry(1, 1);
    pad.rotateX(-Math.PI / 2);
    this.shadows = new InstancedMesh(pad, shadow, capacity);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = -1;
    this.glass.mesh.renderOrder = 1;

    for (let slot = 0; slot < capacity; slot += 1) {
      const wheels: number[] = [];
      for (let k = 0; k < WHEELS_PER_SLOT; k += 1)
        wheels.push(this.wheels.mesh.addInstance(this.wheels.empty));
      this.slots.push({
        body: this.body.mesh.addInstance(this.body.empty),
        glass: this.glass.mesh.addInstance(this.glass.empty),
        lamps: this.lamps.mesh.addInstance(this.lamps.empty),
        wheels,
      });
      this.hide(slot);
    }
    this.object.add(
      this.marks.mesh,
      this.glow.mesh,
      this.heads,
      this.torsos,
      this.shadows,
      this.body.mesh,
      this.wheels.mesh,
      this.lamps.mesh,
      this.glass.mesh,
    );
    void loadStreetCars()
      .then((cars) => {
        if (this.disposed) return;
        this.models = new ModelLayer(capacity, cars);
        this.models.setEnvironment(this.environment);
        this.object.add(this.models.object);
      })
      .catch(() => {
        /* Offline or missing: the code-built bodies stay, which is the street as it was. */
      });
  }

  /** Reflections for the paint and glass, when the scene has none of its own. */
  setEnvironment(texture: Texture | null): void {
    this.environment = texture;
    this.models?.setEnvironment(texture);
    for (const material of this.materials) {
      if ('envMap' in material) {
        material.envMap = texture;
        material.needsUpdate = true;
      }
    }
  }

  /** Build one waiting kind. Call once a frame. Returns whether anything was built. */
  tick(): boolean {
    const next = this.waiting.values().next();
    if (next.done === true) return false;
    this.waiting.delete(next.value);
    this.register(next.value);
    return true;
  }

  /** Build every kind now. For a showroom or a test, never for a street. */
  prepare(ids: readonly VehicleKindId[]): void {
    for (const id of ids) if (!this.kinds.has(id)) this.register(id);
    for (const id of ids) this.waiting.delete(id);
  }

  private register(id: VehicleKindId): void {
    const near = vehicleGeometry(id, 'near');
    const far = vehicleGeometry(id, 'far');
    const pair = (
      batch: Batch,
      pick: (b: BuiltVehicle) => BufferGeometry | null,
    ): Record<Lod, number> | null => {
      const n = pick(near);
      const f = pick(far);
      if (n === null || f === null) return null;
      return { near: batch.add(n), far: batch.add(f) };
    };
    const bodies = pair(this.body, (b) => b.body);
    if (bodies === null) return;
    const kind = vehicleKind(id);
    this.kinds.set(id, {
      body: bodies,
      glass: pair(this.glass, (b) => b.glass),
      lamps: pair(this.lamps, (b) => b.lamps),
      wheels: near.wheels,
      spoked: near.rim === 'spoked',
      rim: new Color(VEHICLE_LOOK.rims[near.rim]),
      length: kind.length,
      width: kind.width,
    });
  }

  private hide(slot: number): void {
    const ids = this.slots[slot];
    if (ids === undefined) return;
    this.models?.hide(slot);
    this.hideBuilt(slot);
    shadowMatrix.makeScale(0, 0, 0);
    this.shadows.setMatrixAt(slot, shadowMatrix);
    this.shadows.instanceMatrix.needsUpdate = true;
    this.clearRiders(slot, 0);
    this.marks.hide(slot);
    this.glow.hide(slot);
  }

  /** Plates, badge and livery, measured on the geometry this slot is drawn with. */
  private writeMarks(
    slot: number,
    vehicle: DrawnVehicle,
    model: string | null,
    near: boolean,
  ): void {
    const places =
      model === null || this.models === null
        ? this.marks.placesFor(vehicle.kindId, 'built', () => [
            vehicleGeometry(vehicle.kindId, 'near').body,
          ])
        : this.marks.placesFor(vehicle.kindId, model, () => this.models?.partsOf(model) ?? []);
    this.marks.write(slot, vehicle.kindId, vehicleSeed(vehicle, slot), vehicleMatrix, places, near);
    this.glow.write(
      slot,
      vehicle.kindId,
      vehicleMatrix,
      vehicle.lamps?.head ?? 0,
      vehicle.lamps?.tail ?? 0,
    );
  }

  /**
   * Where riders can sit in a kind, driver first: the data shape's own seats
   * for a car, and the window seats down both sides of a bus.
   */
  private seatsOf(kindId: VehicleKindId): readonly RiderSeat[] {
    const known = this.riderSeats.get(kindId);
    if (known !== undefined) return known;
    const kind = vehicleKind(kindId);
    const shape = vehicleShape(kindId);
    const seats: RiderSeat[] = [];
    if (kind.wheels === 4) {
      const driver = shape.seats.find((place) => place.role === 'driver');
      if (driver !== undefined) {
        seats.push(driver.hip);
        for (const place of shape.seats) if (place.role !== 'driver') seats.push(place.hip);
        const bus = !shape.seats.some((place) => place.id === 'front-passenger');
        if (bus) {
          const out = kind.width * OCC.busSeatOut;
          for (
            let z = driver.hip.z - OCC.busFirstRowBackM;
            z > -kind.length / 2 + 1 && seats.length < OCC.maxPerVehicle;
            z -= OCC.busRowM
          ) {
            seats.push({ x: out, y: driver.hip.y, z });
            if (seats.length < OCC.maxPerVehicle) seats.push({ x: -out, y: driver.hip.y, z });
          }
        }
      }
    }
    const capped = seats.slice(0, OCC.maxPerVehicle);
    this.riderSeats.set(kindId, capped);
    return capped;
  }

  /** Hide a slot's rider places from `from` on. */
  private clearRiders(slot: number, from: number): void {
    for (let i = from; i < OCC.maxPerVehicle; i += 1) {
      this.heads.setMatrixAt(slot * OCC.maxPerVehicle + i, ZERO);
      this.torsos.setMatrixAt(slot * OCC.maxPerVehicle + i, ZERO);
    }
    this.heads.instanceMatrix.needsUpdate = true;
    this.torsos.instanceMatrix.needsUpdate = true;
  }

  /**
   * Somebody at the wheel: every vehicle with its lamps in use is being
   * driven, and nothing in this city drives itself (wave 54). Some carry a
   * passenger or two, a bus its riders at the windows, each raccoon its own
   * size, fur and top, the same every time that vehicle is drawn. A parked
   * car, written with its lamps left out, sits empty.
   */
  private writeDriver(slot: number, vehicle: DrawnVehicle): void {
    const seats = vehicle.lamps === undefined ? [] : this.seatsOf(vehicle.kindId);
    const seed = vehicleSeed(vehicle, slot);
    const bus = seats.length > 4;
    let placed = 0;
    seats.forEach((seat, i) => {
      const chance =
        i === 0
          ? 100
          : bus
            ? OCC.busRiderPct
            : i === 1
              ? OCC.frontPassengerPct
              : OCC.rearPassengerPct;
      if (roll(seed, i, 1) >= chance) return;
      const [small, large] = OCC.scale;
      const size = small + ((large - small) * roll(seed, i, 2)) / 99;
      /* Sat on the seat, the head over the hip, scaled about the hip. */
      riderLocal.makeScale(size, size, size);
      riderLocal.setPosition(seat.x, seat.y + OCC.headAboveHipM * size, seat.z - 0.06);
      riderMatrix.multiplyMatrices(vehicleMatrix, riderLocal);
      const at = slot * OCC.maxPerVehicle + placed;
      this.heads.setMatrixAt(at, riderMatrix);
      this.torsos.setMatrixAt(at, riderMatrix);
      this.heads.setColorAt(
        at,
        riderTint.set(OCC.fur[roll(seed, i, 3) % OCC.fur.length] ?? '#ffffff'),
      );
      this.torsos.setColorAt(
        at,
        riderTint.set(OCC.tops[roll(seed, i, 4) % OCC.tops.length] ?? '#888888'),
      );
      placed += 1;
    });
    this.clearRiders(slot, placed);
    if (this.heads.instanceColor !== null) this.heads.instanceColor.needsUpdate = true;
    if (this.torsos.instanceColor !== null) this.torsos.instanceColor.needsUpdate = true;
  }

  /** Hide the code-built parts of a slot only. */
  private hideBuilt(slot: number): void {
    const ids = this.slots[slot];
    if (ids === undefined) return;
    this.body.mesh.setVisibleAt(ids.body, false);
    this.glass.mesh.setVisibleAt(ids.glass, false);
    this.lamps.mesh.setVisibleAt(ids.lamps, false);
    for (const wheel of ids.wheels) this.wheels.mesh.setVisibleAt(wheel, false);
  }

  /**
   * Write vehicles into slots `first` to `last`. `vehicles[0]` lands in
   * `first`; a slot in the range with no vehicle is hidden.
   */
  write(
    vehicles: readonly DrawnVehicle[],
    first: number,
    last: number,
    viewer?: FleetViewer,
    seconds = 0,
  ): void {
    const blinkOn = seconds % VEHICLE_LOOK.blinkSeconds < VEHICLE_LOOK.blinkSeconds / 2;
    let glow = 0;
    for (let slot = first; slot < Math.min(last, this.capacity); slot += 1) {
      const vehicle = vehicles[slot - first];
      const ids = this.slots[slot];
      if (ids === undefined) continue;
      if (vehicle === undefined) {
        this.hide(slot);
        continue;
      }
      const kind = this.kinds.get(vehicle.kindId);
      if (kind === undefined) {
        this.waiting.add(vehicle.kindId);
        this.hide(slot);
        continue;
      }
      const away =
        viewer === undefined ? 0 : Math.hypot(vehicle.x - viewer.x, vehicle.z - viewer.z);
      if (away > VEHICLE_LOOK.farM) {
        this.hide(slot);
        continue;
      }
      const lod: Lod = away < VEHICLE_LOOK.detailM * this.detail ? 'near' : 'far';
      position.set(vehicle.x, 0, vehicle.z);
      turn.setFromAxisAngle(Y_AXIS, vehicle.facing);
      vehicleMatrix.compose(position, turn, unitScale);

      const model = VEHICLE_MODELS[vehicle.kindId];
      if (this.models !== null && model !== undefined && this.models.cars.has(model)) {
        this.hideBuilt(slot);
        const modelLod = away < VEHICLE_FINISH.detailM * this.detail ? 'near' : 'far';
        this.models.place(slot, model, modelLod, vehicleMatrix, paint.set(vehicle.colour));
        glow = Math.max(glow, vehicle.lamps?.head ?? 0);
        this.writeShadow(slot, kind);
        this.writeDriver(slot, vehicle);
        this.writeMarks(slot, vehicle, model, away < VEHICLE_FINISH.detailM);
        continue;
      }
      this.models?.hide(slot);

      this.place(this.body, ids.body, kind.body[lod], vehicleMatrix);
      this.body.mesh.setColorAt(ids.body, paint.set(vehicle.colour));
      if (kind.glass === null) this.glass.mesh.setVisibleAt(ids.glass, false);
      else this.place(this.glass, ids.glass, kind.glass[lod], vehicleMatrix);
      if (kind.lamps === null) this.lamps.mesh.setVisibleAt(ids.lamps, false);
      else {
        this.place(this.lamps, ids.lamps, kind.lamps[lod], vehicleMatrix);
        this.lamps.mesh.setColorAt(ids.lamps, encodeLamps(vehicle.lamps, blinkOn));
      }
      this.writeWheels(ids.wheels, kind, vehicle, lod);
      this.writeShadow(slot, kind);
      this.writeDriver(slot, vehicle);
      this.writeMarks(slot, vehicle, null, away < VEHICLE_LOOK.detailM);
    }
    this.models?.setLampGlow(glow);
  }

  /** The soft dark pad under a vehicle; `position` and `turn` hold its pose. */
  private writeShadow(slot: number, kind: KindIds): void {
    const look = VEHICLE_LOOK.shadow;
    shadowMatrix.compose(
      position.setY(0.012),
      turn,
      shadowScale.set(kind.width * look.widthShare, 1, kind.length * look.lengthShare),
    );
    this.shadows.setMatrixAt(slot, shadowMatrix);
    this.shadows.instanceMatrix.needsUpdate = true;
  }

  private place(batch: Batch, instance: number, geometry: number, matrix: Matrix4): void {
    if (batch.mesh.getGeometryIdAt(instance) !== geometry)
      batch.mesh.setGeometryIdAt(instance, geometry);
    batch.mesh.setMatrixAt(instance, matrix);
    batch.mesh.setVisibleAt(instance, true);
  }

  private writeWheels(
    ids: readonly number[],
    kind: KindIds,
    vehicle: DrawnVehicle,
    lod: Lod,
  ): void {
    const geometry = kind.spoked ? this.wheelIds.spoked : this.wheelIds[lod];
    const spin = vehicle.spin ?? 0;
    const steer = vehicle.steer ?? 0;
    ids.forEach((id, k) => {
      const mount = kind.wheels[k];
      if (mount === undefined) {
        this.wheels.mesh.setVisibleAt(id, false);
        return;
      }
      /* Vehicle, then the hub's place, then steer, spin, the mirror for the
         right-hand side (its face looks out to -X), then the size. */
      wheelLocal.makeTranslation(mount.x, mount.y, mount.z);
      if (mount.steers && steer !== 0)
        wheelLocal.multiply(wheelPart.makeRotationAxis(Y_AXIS, steer));
      wheelLocal.multiply(wheelPart.makeRotationAxis(X_AXIS, spin));
      if (mount.x < 0) wheelLocal.multiply(wheelPart.makeRotationAxis(Y_AXIS, Math.PI));
      wheelLocal.multiply(wheelPart.makeScale(mount.width, mount.radius, mount.radius));
      wheelMatrix.multiplyMatrices(vehicleMatrix, wheelLocal);
      this.place(this.wheels, id, geometry, wheelMatrix);
      this.wheels.mesh.setColorAt(id, kind.rim);
    });
  }

  /** One of the four batches, for a test to read back what was written. */
  batch(part: 'body' | 'glass' | 'lamps' | 'wheels'): BatchedMesh {
    return this[part].mesh;
  }

  /** How many kinds are built, for a test or a read-out. */
  get builtKinds(): number {
    return this.kinds.size;
  }

  dispose(): void {
    this.disposed = true;
    this.models?.dispose();
    this.body.mesh.dispose();
    this.glass.mesh.dispose();
    this.lamps.mesh.dispose();
    this.wheels.mesh.dispose();
    this.shadows.dispose();
    this.heads.geometry.dispose();
    this.torsos.geometry.dispose();
    this.marks.dispose();
    this.glow.dispose();
    this.heads.dispose();
    this.torsos.dispose();
    for (const material of this.materials) material.dispose();
  }
}

/**
 * A vehicle's own seed for its plate and maker: its traffic id when it has
 * one, else its place in the list it was handed in and its paint. Never its
 * position, so a car driven by a scene without ids keeps its plate as it goes.
 */
function vehicleSeed(vehicle: DrawnVehicle, slot: number): number {
  if (vehicle.sound !== undefined) return vehicle.sound.id;
  let h = slot * 2_654_435_761;
  for (let i = 0; i < vehicle.colour.length; i += 1)
    h = Math.imul(h ^ vehicle.colour.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

/** Lamp state into a colour: red head, green tail, blue the indicator bits. */
export function encodeLamps(lamps: VehicleLamps | undefined, blinkOn: boolean): Vector4 {
  if (lamps === undefined) return lampState.set(0, 0, 0, 1);
  let bits = 0;
  if (blinkOn && (lamps.indicator === 'left' || lamps.indicator === 'hazard')) bits += 1;
  if (blinkOn && (lamps.indicator === 'right' || lamps.indicator === 'hazard')) bits += 2;
  if (lamps.reverse) bits += 4;
  return lampState.set(lamps.head, lamps.tail, bits / 8, 1);
}
