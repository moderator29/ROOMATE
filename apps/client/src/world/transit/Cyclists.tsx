/**
 * Raccoons on bicycles, riding the painted cycle lanes.
 *
 * The bikes are a traffic fleet of their own (`bikeFleet.ts`), stepped by
 * the same rules as the cars: they keep their spacing, stop on the painted
 * line on red and go on green, and stop short of anybody in their way —
 * the crowd, the player, a car crossing in front. They report where they
 * are, with the way they face, so a car stops for a bike in front of it
 * but not for one keeping its own lane beside it (`yield.ts`).
 *
 * This draws the bikes (`bicycles.ts`: frame, steering, wheels, cranks)
 * and hands the far crowd its riders (`rideLink.ts`): each a raccoon of
 * the cast, sat on the saddle, pedalling at the wheels' pace, braking to
 * a stop with a foot on the road, and ringing the bell at anybody who
 * stands in the cycle lane.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Frustum, Matrix4, Quaternion, Sphere, Vector3, type InstancedMesh } from 'three';
import {
  BIKE_STYLES,
  CLOCK,
  CYCLING,
  FIGURE_HEIGHT_M,
  type BikeStyleId,
  type CrowdModelId,
} from '@roomate/content';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  trafficCapacity,
  vehiclePose,
  type SignalNode,
  type TrafficLane,
  type TrafficState,
} from '@roomate/sim';
import { playAt } from '../../audio/engine/engine.ts';
import { useProfile } from '../../state/profile.ts';
import { RIDERS } from '../life/crowdBake.ts';
import { hashUnit } from '../life/crowdCasting.ts';
import type { CrowdRider, RideLink } from '../life/rideLink.ts';
import {
  reportCharacters,
  spotsExcept,
  useCharacterSource,
  type CharacterSpot,
} from '../presence/characterSpots.ts';
import { vehicleFootprints } from '../presence/vehicleFootprints.ts';
import { BIKE_POINTS, buildBikeKit, steerPivot, steerTurn, type BikeShape } from './bicycles.ts';
import { BIKE_FLEET } from './bikeFleet.ts';

/** How many bikes the cycle lanes can carry, for sizing the riders' slots. */
export function bikeCapacity(lanes: readonly TrafficLane[]): number {
  return trafficCapacity(lanes, BIKE_FLEET);
}

export interface CyclistsProps {
  /** The cycle lanes (`cycleLanesOfDistrict`). */
  readonly lanes: readonly TrafficLane[];
  readonly seed: string;
  readonly hours: number;
  readonly signals?: readonly SignalNode[];
  /** Signal seconds, the same running clock the poles and the cars read. */
  readonly clockRef?: { readonly current: number };
  /** Where the riders go to be drawn by the crowd. */
  readonly link: RideLink;
}

/** Who rides which bike: fixed by the bike's id, so a rider keeps their bike. */
interface Bike {
  readonly style: BikeStyleId;
  readonly colour: Color;
  readonly model: CrowdModelId;
  readonly coat: string;
  readonly height: number;
  spin: number;
  crank: number;
  foot: number;
  steer: number;
  bellIn: number;
}

const COATS = ['#3c5a7a', '#7a3f3a', '#4f6b4a', '#8a7a5a', '#2f3640', '#9a6a3a', '#5a4a6a'];
const STYLE_IDS: readonly BikeStyleId[] = ['city', 'road', 'cargo'];
/** Cranks turn this much slower than the wheels: the gear. */
const GEAR = 2.4;
/** A stopped rider's left crank, back and down, so the right foot is up and ready. */
const STOPPED_CRANK = Math.PI * 1.2;

function pickStyle(unit: number): BikeStyleId {
  const total = BIKE_STYLES.reduce((sum, style) => sum + style.weight, 0);
  let ticket = unit * total;
  for (const style of BIKE_STYLES) {
    ticket -= style.weight;
    if (ticket <= 0) return style.id;
  }
  return 'city';
}

function bikeFor(id: number, avoid: CrowdModelId | null): Bike {
  const key = `bike:${String(id)}`;
  const style = pickStyle(hashUnit(`${key}:style`));
  const colours = BIKE_STYLES.find((s) => s.id === style)?.colours ?? ['#2f6b5a'];
  const colour = colours[Math.floor(hashUnit(`${key}:paint`) * colours.length)] ?? '#2f6b5a';
  const riders = RIDERS.filter((model) => model !== avoid);
  const model = riders[Math.floor(hashUnit(`${key}:rider`) * riders.length)] ?? 'student';
  return {
    style,
    colour: new Color(colour),
    model,
    coat: COATS[Math.floor(hashUnit(`${key}:coat`) * COATS.length)] ?? '#3c5a7a',
    height: FIGURE_HEIGHT_M * (0.95 + hashUnit(`${key}:tall`) * 0.1),
    spin: hashUnit(`${key}:spin`) * Math.PI * 2,
    crank: hashUnit(`${key}:crank`) * Math.PI * 2,
    foot: 0,
    steer: 0,
    bellIn: 0,
  };
}

/** Every vehicle on the road, as points down its length with the way it faces. */
function carPoints(out: CharacterSpot[]): void {
  for (const box of vehicleFootprints()) {
    const sx = box.maxX - box.minX;
    const sz = box.maxZ - box.minZ;
    const alongX = sx > sz;
    const length = Math.max(sx, sz);
    const cx = (box.minX + box.maxX) / 2;
    const cz = (box.minZ + box.maxZ) / 2;
    const steps = Math.max(1, Math.ceil(length));
    for (let i = 0; i <= steps; i += 1) {
      const t = -length / 2 + (length * i) / steps;
      out.push({
        x: alongX ? cx + t : cx,
        z: alongX ? cz : cz + t,
        facing: alongX ? Math.PI / 2 : 0,
      });
    }
  }
}

const UP = new Vector3(0, 1, 0);
const scratch = {
  base: new Matrix4(),
  part: new Matrix4(),
  out: new Matrix4(),
  turn: new Quaternion(),
  spinTurn: new Quaternion(),
  position: new Vector3(),
  scale: new Vector3(),
  pivot: new Vector3(),
  negPivot: new Matrix4(),
  steer: new Matrix4(),
  at: new Vector3(),
  view: new Matrix4(),
  frustum: new Frustum(),
  reach: new Sphere(new Vector3(), CYCLING.seenMarginM),
};
const AXLE = new Vector3(1, 0, 0);
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const METAL = new Color('#c4c8cc');

/** The base matrix of a bike: on the road at its pose, turned, drawn at its rider's leg. */
function baseOf(x: number, z: number, facing: number, leg: number, out: Matrix4): Matrix4 {
  scratch.turn.setFromAxisAngle(UP, facing);
  scratch.position.set(x, 0, z);
  scratch.scale.set(leg, leg, leg);
  return out.compose(scratch.position, scratch.turn, scratch.scale);
}

/** The steering, about the head tube, in bike space. */
function steerOf(angle: number, out: Matrix4): Matrix4 {
  const pivot = steerPivot(scratch.pivot);
  scratch.negPivot.makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  out.makeRotationFromQuaternion(steerTurn(angle, scratch.turn));
  out.premultiply(scratch.part.makeTranslation(pivot.x, pivot.y, pivot.z));
  return out.multiply(scratch.negPivot);
}

/** A wheel in bike space: at its axle, turned by its spin, at its size. */
function wheelAt(wheel: BikeShape['rear'], spin: number, out: Matrix4): Matrix4 {
  scratch.spinTurn.setFromAxisAngle(AXLE, spin);
  scratch.at.set(wheel.at[0], wheel.at[1], wheel.at[2]);
  scratch.scale.set(wheel.width, wheel.radius, wheel.radius);
  return out.compose(scratch.at, scratch.spinTurn, scratch.scale);
}

export function Cyclists({
  lanes,
  seed,
  hours,
  signals,
  clockRef,
  link,
}: CyclistsProps): React.JSX.Element {
  const kit = useMemo(() => buildBikeKit(), []);
  useEffect(() => () => kit.dispose(), [kit]);
  const capacity = useMemo(() => bikeCapacity(lanes), [lanes]);
  const laneById = useMemo(() => new Map(lanes.map((lane) => [lane.id, lane])), [lanes]);
  /* The lanes are filled once, for the hour the street opened at. */
  const openingHour = useRef(hours);
  const first = useMemo(
    () => seedTraffic(createTraffic(`${seed}:bikes`), lanes, openingHour.current, BIKE_FLEET),
    [seed, lanes],
  );
  const state = useRef<TrafficState>(first);
  useEffect(() => {
    state.current = first;
  }, [first]);
  const hoursRef = useRef(hours);
  useEffect(() => {
    hoursRef.current = hours;
  }, [hours]);
  const bikes = useRef(new Map<number, Bike>());
  const source = useCharacterSource('cyclists');
  const others = useRef<CharacterSpot[]>([]);
  const spots = useRef<CharacterSpot[]>([]);
  const characterId = useProfile((s) => s.characterId);
  const avoid = RIDERS.find((model) => model === characterId) ?? null;

  const frames = useRef(new Map<BikeStyleId, InstancedMesh>());
  const fronts = useRef(new Map<BikeStyleId, InstancedMesh>());
  const wheels = useRef<InstancedMesh>(null);
  const cranks = useRef<InstancedMesh>(null);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    const clock = clockRef?.current ?? hoursRef.current * CLOCK.secondsPerSimHour;
    const walkers = spotsExcept(source, others.current);
    carPoints(walkers);
    state.current = stepTraffic(state.current, lanes, dt, {
      hour: hoursRef.current,
      walkers,
      clockSeconds: clock,
      fleet: BIKE_FLEET,
      ...(signals === undefined ? {} : { signals }),
    });
    const rung = new Set(state.current.honks ?? []);

    const mine = spots.current;
    mine.length = 0;
    const counts = new Map<BikeStyleId, number>();
    let wheelCount = 0;
    let crankCount = 0;
    let riders = 0;
    const fits = link.fits;
    const wheelMesh = wheels.current;
    const crankMesh = cranks.current;
    if (wheelMesh === null || crankMesh === null) return;

    scratch.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    scratch.frustum.setFromProjectionMatrix(scratch.view);

    for (const vehicle of state.current.vehicles) {
      const lane = laneById.get(vehicle.laneId);
      if (lane === undefined) continue;
      const pose = vehiclePose(lane, vehicle);
      mine.push({ x: pose.x, z: pose.z, facing: pose.facing });
      let bike = bikes.current.get(vehicle.id);
      if (bike === undefined || bike.model === avoid) {
        bike = bikeFor(vehicle.id, avoid);
        bikes.current.set(vehicle.id, bike);
      }
      const fit = fits?.get(bike.model);
      if (fit === undefined) continue;
      const leg = fit.leg * bike.height;
      const shape = kit.shapes[bike.style];

      /* The wheels follow the metres covered; the cranks follow the wheels
         while pedalling, and wind back to the ready position when stopped. */
      const rearRadius = shape.rear.radius * leg;
      const roll = (vehicle.speedMps * dt) / rearRadius;
      bike.spin = (bike.spin + roll) % (Math.PI * 2);
      const stopped = vehicle.speedMps < CYCLING.footDownMps;
      const ease = Math.min(1, dt / CYCLING.footEaseSeconds);
      bike.foot += ((stopped ? 1 : 0) - bike.foot) * ease;
      if (stopped) {
        const back = Math.atan2(
          Math.sin(STOPPED_CRANK - bike.crank),
          Math.cos(STOPPED_CRANK - bike.crank),
        );
        bike.crank += back * ease;
      } else {
        bike.crank += roll / GEAR;
      }
      bike.crank = ((bike.crank % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      /* The bars wander a touch at a walking pace, and hold still at speed. */
      const slow = 1 - Math.min(1, vehicle.speedMps / 3);
      const wander = Math.sin(bike.spin * 0.7 + vehicle.id) * CYCLING.wobble.radians * (0.3 + slow);
      bike.steer += ((stopped ? 0 : wander) - bike.steer) * ease;

      bike.bellIn = Math.max(0, bike.bellIn - dt);
      if (rung.has(vehicle.id) && bike.bellIn === 0) {
        playAt('busBell', { x: pose.x, y: 1, z: pose.z }, { cls: 'small', gain: 0.6 });
        bike.bellIn = CYCLING.bellEverySeconds;
      }

      /* Ridden on, heard and walked round, but nobody is looking. */
      scratch.reach.center.set(pose.x, 0, pose.z);
      if (!scratch.frustum.intersectsSphere(scratch.reach)) continue;

      const base = baseOf(pose.x, pose.z, pose.facing, leg, scratch.base);
      const n = counts.get(bike.style) ?? 0;
      counts.set(bike.style, n + 1);
      const frameMesh = frames.current.get(bike.style);
      const frontMesh = fronts.current.get(bike.style);
      frameMesh?.setMatrixAt(n, base);
      frameMesh?.setColorAt(n, bike.colour);
      const steer = steerOf(bike.steer, scratch.steer);
      frontMesh?.setMatrixAt(n, scratch.out.multiplyMatrices(base, steer));
      frontMesh?.setColorAt(n, bike.colour);

      wheelMesh.setMatrixAt(
        wheelCount,
        scratch.out.multiplyMatrices(base, wheelAt(shape.rear, bike.spin, scratch.part)),
      );
      wheelMesh.setColorAt(wheelCount, METAL);
      wheelCount += 1;
      const frontRoll = bike.spin * (shape.rear.radius / shape.wheel.radius);
      const front = wheelAt(shape.wheel, frontRoll, scratch.part);
      if (shape.wheelSteers) front.premultiply(steer);
      wheelMesh.setMatrixAt(wheelCount, scratch.out.multiplyMatrices(base, front));
      wheelMesh.setColorAt(wheelCount, METAL);
      wheelCount += 1;

      scratch.spinTurn.setFromAxisAngle(AXLE, bike.crank);
      scratch.at.set(BIKE_POINTS.bb[0], BIKE_POINTS.bb[1], BIKE_POINTS.bb[2]);
      scratch.scale.set(1, 1, 1);
      scratch.part.compose(scratch.at, scratch.spinTurn, scratch.scale);
      crankMesh.setMatrixAt(crankCount, scratch.out.multiplyMatrices(base, scratch.part));
      crankCount += 1;

      /* The rider: hips on the saddle, which the bike carries. */
      if (riders < link.capacity) {
        scratch.at.set(0, BIKE_POINTS.saddle, 0).applyMatrix4(base);
        const rider: CrowdRider = link.riders[riders] ?? {
          model: bike.model,
          x: 0,
          y: 0,
          z: 0,
          facing: 0,
          height: 1,
          crank: 0,
          footDown: 0,
          coat: bike.coat,
        };
        rider.model = bike.model;
        rider.x = scratch.at.x;
        rider.y = scratch.at.y;
        rider.z = scratch.at.z;
        rider.facing = pose.facing;
        rider.height = bike.height;
        rider.crank = bike.crank;
        rider.footDown = bike.foot < 0.02 ? 0 : bike.foot;
        rider.coat = bike.coat;
        link.riders[riders] = rider;
        riders += 1;
      }
    }
    link.count = riders;
    reportCharacters(source, mine);

    for (const id of STYLE_IDS) {
      const frameMesh = frames.current.get(id);
      const frontMesh = fronts.current.get(id);
      const count = counts.get(id) ?? 0;
      for (const mesh of [frameMesh, frontMesh]) {
        if (mesh === undefined) continue;
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      }
    }
    wheelMesh.count = wheelCount;
    wheelMesh.instanceMatrix.needsUpdate = true;
    if (wheelMesh.instanceColor !== null) wheelMesh.instanceColor.needsUpdate = true;
    crankMesh.count = crankCount;
    crankMesh.instanceMatrix.needsUpdate = true;

    if (bikes.current.size > capacity * 2) {
      const live = new Set(state.current.vehicles.map((v) => v.id));
      for (const id of [...bikes.current.keys()]) if (!live.has(id)) bikes.current.delete(id);
    }
  });

  const prime = (mesh: InstancedMesh | null): void => {
    if (mesh === null) return;
    mesh.setMatrixAt(0, HIDDEN);
    mesh.setColorAt(0, METAL);
    mesh.count = 0;
  };

  return (
    <group>
      {STYLE_IDS.map((id) => (
        <group key={id}>
          <instancedMesh
            ref={(mesh) => {
              if (mesh === null) frames.current.delete(id);
              else frames.current.set(id, mesh);
            }}
            args={[kit.shapes[id].frame, kit.material, capacity]}
            frustumCulled={false}
            onUpdate={prime}
          />
          <instancedMesh
            ref={(mesh) => {
              if (mesh === null) fronts.current.delete(id);
              else fronts.current.set(id, mesh);
            }}
            args={[kit.shapes[id].front, kit.material, capacity]}
            frustumCulled={false}
            onUpdate={prime}
          />
        </group>
      ))}
      <instancedMesh
        ref={wheels}
        args={[kit.wheel, kit.material, capacity * 2]}
        frustumCulled={false}
        onUpdate={prime}
      />
      <instancedMesh
        ref={cranks}
        args={[kit.cranks, kit.material, capacity]}
        frustumCulled={false}
        onUpdate={prime}
      />
    </group>
  );
}
