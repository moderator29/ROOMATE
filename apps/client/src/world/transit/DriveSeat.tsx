/**
 * The drive itself: the stick in the player's thumb, the car on the road.
 *
 * `packages/sim/src/transit/driving.ts` has been the whole rule of this
 * since lane W wrote it — approach, enter, sit, drive, steer, brake,
 * reverse, park, exit — and nothing on the client read a line of it, so a
 * player could own a car, see it at their kerb, and never get into it. This
 * is the wire.
 *
 * It decides nothing. Every frame it turns the stick into a `DriveInput`,
 * hands it to `stepDriveClear`, and writes the answer into the three places
 * that need it: the fleet's spare slot, so the car is drawn as a car; the
 * camera's aim, so the lens looks up the road rather than at the roof; and
 * the player's own rig, so the raccoon is sitting in the driver's seat
 * rather than standing in the gutter beside it.
 *
 * It costs **no draw call**. The vehicle goes into the same eight instanced
 * meshes the street's traffic is drawn from (`docs/FEEL.md` §6: a new kind
 * is a slot, not a mesh) and the driver is the raccoon the scene already
 * had.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import {
  DRIVE_FEEL,
  DRIVER_LIFE,
  DRIVE_VIEW,
  COURTESY_CAR,
  CYCLING,
  RIDER,
  HERO_CAR,
  VEHICLE_LOOK,
  VEHICLE_SHAPE,
  collectionModelForKind,
  lampsOnAt,
  vehicleKind,
} from '@roomate/content';
import {
  isParked,
  parkedAt,
  seatHeight,
  seatSpot,
  exitSpot,
  bodySpots,
  AT_REST_ON_SPRINGS,
  kickSprings,
  LEVEL,
  leanOf,
  roadShiver,
  stepSprings,
  NOT_WAITING,
  stepDriveAmong,
  stepPastPeople,
  stepYieldWait,
  stickToDrive,
  topSpeedOf,
  type Bounds,
  type DriveState,
  type Springs,
  type Obstacles,
  type RestFrame,
  type YieldWait,
} from '@roomate/sim';
import type { InputSource } from '../../input/useInput.ts';
import { driveView, playerFacing } from '../../scene/cameraView.ts';
import { perfStats } from '../../perf/stats.ts';
import { useDriving, type DrivableVehicle, type HeldBy } from '../../state/driving.ts';
import { LOOK_HEIGHT_M } from '../../scene/motion.ts';
import { AT_EASE, driverPose, stepDriverLife } from './driverLife.ts';
import type { Ride } from '../../scene/LocalPlayer.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { seatFrameOf, worldOf } from '../vehicles/seat.ts';
import { seatRest, waitSpot } from '../vehicles/hero/ride.ts';
import { characterSpots } from '../presence/characterSpots.ts';
import { reportDrivenCar, soundDrivenHorn } from '../presence/drivenCar.ts';
import { vehicleFootprints, vehicleTopM } from '../presence/vehicleFootprints.ts';
import { playSound } from '../../audio/bus.ts';
import { leaveTheWheel } from './driverSeat.ts';
import { poseRider, riderPoints, rides } from './riderPose.ts';
import { bumpSound } from './bumps.ts';
import { nextGetInGag, playGetInGag, type GetInGag } from './getInGag.ts';
import { wheelGrip } from '../vehicles/hero/wheelGrip.ts';
import { endDrive, reportDrive, roadAt } from './driveNav.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { drivePace, noteBump } from './driveBench.ts';
import {
  BEAT_START,
  GET_IN,
  GET_OUT_CONTACTS,
  getInContacts,
  heroGetIn,
  heroGetOut,
  stepBeat,
  walkUp,
} from './heroBeats.ts';
import { useProfile } from '../../state/profile.ts';
import { drivenRig, openDoor } from '../vehicles/hero/drivenRig.ts';

export interface DriveSeatProps {
  readonly vehicle: DrivableVehicle;
  /** The same stick the raccoon walks on. While driving it steers. */
  readonly input: InputSource;
  /** The buildings. A car cannot be driven through one. */
  readonly obstacles: Obstacles;
  /** The carriageways. Off them a car is held to a crawl. */
  readonly roads: readonly Bounds[];
  /** The hour on the street's clock, for the lamps. */
  readonly hour: number;
  /** The day, so a lent car knows when to go home. */
  readonly day: number;
  /** The vehicle's pose, written every frame for `Traffic` to draw. */
  readonly drivenRef: { current: DrawnVehicle | null };
  /** Where the raccoon's body and mover go, written every frame. */
  readonly rideRef: { current: Ride | null };
  /** The camera's aim, which runs ahead of a moving car. */
  readonly focusRef: { readonly current: [number, number, number] };
  /** Where the world streams from, and what the traffic gives way to. */
  readonly viewerRef: { current: { x: number; z: number } };
  readonly walkersRef: { current: readonly { x: number; z: number }[] };
  /** True while the vehicle has stopped. The prompt polls it. */
  readonly stoppedRef: { current: boolean };
}

const sillAt = new Vector3();

/** How far off the point he looks at is, metres. */
const LOOK_M = 6;

/** Beside the driver's door, facing it, in the hero car's own frame. */
const HERO_DOOR = waitSpot('driver');

/** The hero car's driver's seat, in the world, for a car standing at `pose`. */
export function heroSeatFrame(pose: { x: number; z: number; facing: number }): RestFrame {
  const seat = seatRest('driver');
  const hip = worldOf({ x: seat.origin.x, y: seat.origin.y, z: seat.origin.z }, pose);
  return {
    origin: hip,
    head: { x: hip.x, z: hip.z },
    facing: pose.facing,
    pose: 'sit',
    exact: true,
  };
}

/** A seat frame carried up and down with the body it is bolted to. */
function lifted(rest: RestFrame, up: number): RestFrame {
  return { ...rest, origin: { ...rest.origin, y: rest.origin.y + up } };
}

/** The seat, `by` metres nearer his own door. */
function shifted(rest: RestFrame, by: number, facing: number): RestFrame {
  const move = <P extends { readonly x: number; readonly z: number }>(at: P): P => ({
    ...at,
    x: at.x + Math.cos(facing) * by,
    z: at.z - Math.sin(facing) * by,
  });
  return { ...rest, origin: move(rest.origin), head: move(rest.head) };
}

export function DriveSeat({
  vehicle,
  input,
  obstacles,
  roads,
  hour,
  day,
  drivenRef,
  rideRef,
  focusRef,
  viewerRef,
  walkersRef,
  stoppedRef,
}: DriveSeatProps): null {
  const kind = useMemo(() => vehicleKind(vehicle.kindId), [vehicle.kindId]);
  const model = useMemo(() => collectionModelForKind(vehicle.kindId), [vehicle.kindId]);
  /* The hero car (`HERO_CAR`) seats him on its own drawn seat, paws on the wheel. */
  const hero = vehicle.kindId === HERO_CAR.street.kind;
  const braking = useDriving((s) => s.braking);
  const park = useDriving((s) => s.park);
  const stage = useDriving((s) => s.stage);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  /* The clocks getting in and getting out are played by, and the beats already sounded. */
  const entering = useRef(BEAT_START);
  const leaving = useRef(BEAT_START);
  /* His walk up to the door, from wherever he stood when he asked to get in. */
  const walk = useRef<ReturnType<typeof walkUp> | null>(null);
  const heard = useRef(new Set<string>());
  const state = useRef<DriveState>(parkedAt(vehicle.x, vehicle.z, vehicle.facing));
  /* How far the wheels have turned: the metres covered over the radius. A
     picture of the drive rather than part of it, so it is not in the sim. */
  const spin = useRef(0);
  /* Read in the frame loop without making the drive re-render on a press. */
  const brakeRef = useRef(braking);
  brakeRef.current = braking;
  const hourRef = useRef(hour);
  hourRef.current = hour;
  /* The body on its springs, eased; and how long somebody has held it up. */
  const body = useRef<Springs>(AT_REST_ON_SPRINGS);
  const grip = useMemo(() => [new Vector3(), new Vector3()] as const, []);
  /* How long he has pushed at something that will not move, and what he does with himself. */
  const heldFor = useRef(0);
  const life = useRef(AT_EASE);
  const windowDown = useRef(0);
  const armOut = useRef(0);
  const hanging = useRef(0);
  /* With less motion asked for, the body neither rolls nor dips nor shivers; a two-wheeler still leans to turn. */
  const calm = useProfile((profile) => profile.settings.reducedMotion);
  /* The one small thing that happens on getting in, and whether it has. */
  const gag = useRef<GetInGag | null>(null);
  const wait = useRef<YieldWait>(NOT_WAITING);
  /* On two wheels: his points on it, the pedals, and the foot he puts down. */
  const rider = useMemo(() => (rides(vehicle.kindId) ? riderPoints() : null), [vehicle.kindId]);
  const crank = useRef<number>(RIDER.readyCrankRad);
  const footDown = useRef(0);

  /* A fresh vehicle is a fresh drive: getting out of one and into another
     must not inherit the first one's speed. */
  useEffect(() => {
    state.current = parkedAt(vehicle.x, vehicle.z, vehicle.facing);
    spin.current = 0;
    entering.current = BEAT_START;
    leaving.current = BEAT_START;
    walk.current = null;
    heard.current = new Set();
    body.current = AT_REST_ON_SPRINGS;
    gag.current = hero ? nextGetInGag() : null;
    crank.current = RIDER.readyCrankRad;
    footDown.current = 0;
    wait.current = NOT_WAITING;
  }, [vehicle.vehicleId, vehicle.x, vehicle.z, vehicle.facing, hero]);

  /* The camera takes the chase view for as long as he is in the seat. */
  useEffect(() => {
    driveView.active = true;
    /* The street's bubbles are hushed while he drives (`drive.module.css`): they lay across the road. */
    document.documentElement.dataset['atTheWheel'] = 'yes';
    return () => {
      delete document.documentElement.dataset['atTheWheel'];
      driveView.active = false;
      driveView.pace = 0;
    };
  }, []);

  /* Anything but the hero car is got out of at once: no belt, no door to swing. */
  useEffect(() => {
    if (stage === 'out' && !hero) useDriving.getState().stepOut();
    if (stage === 'in' && !hero) useDriving.getState().setStage('ready');
  }, [stage, hero]);

  /*
   * Where it was left, recorded as the player steps out. In the effect's
   * cleanup rather than in the exit handler, so a car is remembered however
   * the drive ended — getting out, walking into a building, or the street
   * being unmounted under it.
   */
  useEffect(
    () => () => {
      const last = state.current;
      park(vehicle.vehicleId, { x: last.x, z: last.z, facing: last.facing, day });
      leaveTheWheel(vehicle.vehicleId);
      drivenRef.current = null;
      rideRef.current = null;
      reportDrivenCar(null);
      /* A car left at the kerb holds nobody up. */
      walkersRef.current = [];
      endDrive();
    },
    [park, vehicle.vehicleId, day, drivenRef, rideRef, walkersRef],
  );

  /* Before everything that draws from it: the car, then him in it, then the lens. */
  useFrame((_, delta) => {
    const seconds = Math.min(delta, DRIVE_FEEL.frameMaxSeconds) * drivePace();
    const out = stageRef.current === 'out';
    /* The hero car's beats: up to the door, in, belt, key; and belt off, door, out. */
    if (walk.current === null) {
      const { x, z, facing } = state.current;
      const dx = viewerRef.current.x - x;
      const dz = viewerRef.current.z - z;
      const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
      walk.current = walkUp({ x: dx * cos - dz * sin, z: dx * sin + dz * cos });
    }
    const up = walk.current;
    if (hero && out) leaving.current = stepBeat(leaving.current, delta, GET_OUT_CONTACTS);
    else if (hero)
      entering.current = stepBeat(
        entering.current,
        delta,
        getInContacts(up.seconds),
        /* No car yet: he waits at the handle, and never sits on nothing. */
        drivenRig.shown ? undefined : up.seconds,
      );
    perfStats.driveBeat = out ? leaving.current.at : entering.current.at - up.seconds;
    const beats = hero
      ? out
        ? heroGetOut(leaving.current.at)
        : heroGetIn(entering.current.at, up)
      : null;
    if (beats !== null) {
      for (const cue of beats.cues) {
        if (heard.current.has(cue.id)) continue;
        heard.current.add(cue.id);
        playSound(cue.sound);
      }
      if (!out && beats.ready && stageRef.current === 'in') useDriving.getState().setStage('ready');
      if (out && beats.done) useDriving.getState().stepOut();
    }
    /* The stick does nothing until the engine is running, nor once he is getting out. */
    const stick = beats === null || (beats.ready && !out) ? input.read() : { x: 0, z: 0 };
    const people = characterSpots();
    /* Among everything else on the street: buildings, the traffic, the cars
       at the kerb, and the kerb itself. Its own footprint is never in the
       list: the fleet reports the road's vehicles, not the player's. */
    const world = { obstacles, vehicles: vehicleFootprints(), roads };
    let asked = stickToDrive(stick, state.current, brakeRef.current || out);
    const steps = Math.max(1, Math.ceil(seconds / DRIVE_FEEL.stepSeconds));
    const dt = seconds / steps;
    let against: HeldBy | null = null;
    for (let step = 0; step < steps; step += 1) {
      const from = state.current;
      asked = stickToDrive(stick, from, brakeRef.current || out);
      const among = stepDriveAmong(from, asked, kind, dt, world);
      if (among.bump !== null) {
        const cue = bumpSound(among.bump);
        playSound(cue.sound, cue.options);
        perfStats.driveBumps += 1;
        noteBump(among.bump.what, from.x, from.z, among.bump.speedMps);
        if (!calm) body.current = kickSprings(body.current, among.bump, from.speedMps >= 0);
      }
      /* However hard the stick is pushed, nobody on foot is driven through:
         the car stops short of them or is held off their toes (DECISIONS
         92611891). The driver is not in the list, he is in the seat. */
      const past = stepPastPeople(from, among.state, kind, people);
      against = past.held ? 'people' : among.against;
      /* Held up by somebody on foot for long enough, the car says so, once,
         and they hop out of its way (`life/nudge.ts`). */
      const held = past.held && Math.abs(asked.throttle) > 0;
      const waited = stepYieldWait(wait.current, held, dt, DRIVER_LIFE.hornAgainSeconds);
      wait.current = waited.wait;
      if (waited.horn) {
        playSound('hornCar');
        soundDrivenHorn();
      }
      const lean = calm && rider === null ? LEVEL : leanOf(from, past.state, dt, kind);
      body.current = stepSprings(body.current, lean, dt, kind);
      spin.current =
        (spin.current + (past.state.coveredM - from.coveredM) / kind.wheelRadius) % (Math.PI * 2);
      state.current = past.state;
    }
    const next = state.current;
    /* Pushing on and going nowhere looks like a broken game unless it says what is in the way. */
    const stuck =
      against !== null && Math.abs(asked.throttle) > 0.2 && Math.abs(next.speedMps) < 0.5;
    heldFor.current = stuck ? heldFor.current + seconds : 0;
    useDriving
      .getState()
      .setHeldBy(heldFor.current > DRIVER_LIFE.heldAfterSeconds ? against : null);
    life.current = stepDriverLife(life.current, next.speedMps, seconds);
    if (rider !== null) {
      const still = Math.abs(next.speedMps) < CYCLING.footDownMps;
      footDown.current +=
        ((still ? 1 : 0) - footDown.current) *
        (1 - Math.exp((-3 * seconds) / CYCLING.footEaseSeconds));
      /* He pedals while he is pushing it along, and coasts with his feet still. */
      if (asked.throttle > 0.05 && next.speedMps > CYCLING.footDownMps)
        crank.current =
          (crank.current + (next.speedMps * seconds) / (kind.wheelRadius * RIDER.gear * 0.6)) %
          (Math.PI * 2);
    }
    const roll = body.current.roll + footDown.current * RIDER.stopLeanRad;
    reportDrivenCar({
      x: next.x,
      z: next.z,
      facing: next.facing,
      length: kind.length,
      width: kind.width,
    });

    const night = lampsOnAt(hourRef.current);
    /* Brake lamps: the pedal, the stick pulled back, or getting out. */
    const slowing = asked.brake || Math.sign(asked.throttle) * next.speedMps < -0.05;

    const share = Math.min(1, Math.abs(next.speedMps) / Math.max(topSpeedOf(kind), 0.001));
    const bounce = calm ? 0 : body.current.heave + roadShiver(next.coveredM, share);
    driveView.pace = share;

    /* The window goes down once the engine runs, and he hangs out of it with an arm over the sill. */
    const down = beats !== null && beats.ready && !out ? 1 : 0;
    windowDown.current = Math.min(
      1,
      Math.max(0, windowDown.current + ((down * 2 - 1) * seconds * 1000) / DRIVER_LIFE.windowMs),
    );
    const lounging = windowDown.current === 1 && Math.abs(asked.steer) < DRIVER_LIFE.armOutSteer;
    armOut.current +=
      ((lounging ? 1 : 0) - armOut.current) *
      (1 - Math.exp((-seconds * 1000) / DRIVER_LIFE.armOutMs));
    hanging.current +=
      (Math.floor(windowDown.current) - hanging.current) *
      (1 - Math.exp((-seconds * 1000) / DRIVER_LIFE.armOutMs));

    /* The car, in the fleet's spare slot. */
    drivenRef.current = {
      x: next.x,
      z: next.z,
      facing: next.facing,
      kindId: vehicle.kindId,
      colour: vehicle.colour,
      spin: spin.current,
      /* The sim's wheel is -1 to 1; the picture's is radians. */
      steer: next.steer * VEHICLE_SHAPE.steerMax,
      roll,
      pitch: rider === null ? body.current.pitch : 0,
      bounce: rider === null ? bounce : 0,
      crank: crank.current,
      lamps: {
        head: night ? VEHICLE_LOOK.levels.headNight : VEHICLE_LOOK.levels.headDay,
        tail: slowing
          ? VEHICLE_LOOK.levels.brake
          : night
            ? VEHICLE_LOOK.levels.tailNight
            : VEHICLE_LOOK.levels.tailDay,
        indicator: 'none',
        reverse: next.speedMps < -0.05,
      },
      // The player's engine, heard from the seat; the id is outside the road's.
      ...(beats === null || beats.engine
        ? { sound: { id: -1, speedMps: next.speedMps, throttle: Math.abs(asked.throttle) } }
        : {}),
      ...(beats === null
        ? {}
        : {
            hero: {
              door: beats.door,
              dash: beats.dash,
              belted: beats.belted,
              window: windowDown.current,
            },
          }),
    };

    /*
     * The driver. The mover goes to the door he will step out of, so letting
     * go of the car puts him beside it rather than wherever he was standing
     * when he got in; the body is lerped onto the seat by the rig's own
     * settle, which is the same move that sits him on a cushion.
     */
    drivenRig.door = openDoor(next, beats?.door ?? 0);
    const door = exitSpot(next, kind);
    const seat = seatSpot(next, kind);
    /* A kind with a model in the collection sits on the seat that model
       draws (`docs/design/VEHICLE-CONTRACT-LANE30.md` §4); a kind without
       one keeps the seat worked out from its box. */
    const saddle =
      rider === null
        ? null
        : poseRider(
            vehicle.kindId,
            {
              x: next.x,
              z: next.z,
              facing: next.facing,
              lean: roll,
              steer: next.steer * VEHICLE_SHAPE.steerMax,
              crank: crank.current,
              footDown: footDown.current,
            },
            rider,
          );
    const pose = driverPose(
      life.current,
      asked.steer,
      next.steer,
      share,
      hanging.current,
      vehicle.vehicleId === COURTESY_CAR.id,
    );
    const rest: RestFrame =
      saddle ??
      (hero
        ? shifted(
            lifted(heroSeatFrame(next), bounce + HERO_CAR.street.seatLiftM + pose.lift),
            pose.shift,
            next.facing,
          )
        : model === undefined
          ? {
              origin: { x: seat.x, y: seatHeight(kind) - DRIVE_VIEW.seatDropM, z: seat.z },
              head: { x: seat.x, z: seat.z },
              facing: next.facing,
              pose: 'sit',
            }
          : seatFrameOf(model, next));
    /* His paws are on the rim from the moment the belt is home, and go round with it. */
    const held = hero && beats?.clip === 'drive' && beats.belted ? grip : null;
    if (held !== null) {
      wheelGrip(
        {
          x: next.x,
          z: next.z,
          facing: next.facing,
          steer: next.steer * VEHICLE_SHAPE.steerMax,
          roll: body.current.roll,
          pitch: body.current.pitch,
          bounce,
        },
        held,
      );
      if (armOut.current > 0.01) {
        const [x, y, z] = DRIVER_LIFE.sill;
        const sill = worldOf({ x, y: y + bounce, z }, next);
        held[0].lerp(sillAt.set(sill.x, sill.y, sill.z), armOut.current);
      }
    }
    const face = out
      ? null
      : playGetInGag(gag.current, entering.current.at - up.seconds - GET_IN.climb);
    /* On his feet beside the hero car, he is where the beats walk him, and that is where he is let go. */
    const foot = beats?.foot ?? null;
    const stands = worldOf(
      foot === null ? { ...HERO_DOOR, y: 0 } : { x: foot.x, y: 0, z: foot.z },
      next,
    );
    rideRef.current =
      beats === null
        ? {
            x: door.x,
            z: door.z,
            facing: next.facing,
            rest,
            ...(rider === null ? {} : { grip: rider.grip, feet: rider.feet, tilt: roll }),
          }
        : {
            x: stands.x,
            z: stands.z,
            facing: next.facing + (foot?.facing ?? HERO_DOOR.facing),
            rest: foot === null ? rest : null,
            speed: foot?.speed ?? 0,
            clip: beats.clip,
            face,
            grip: held,
            ...(held === null
              ? {}
              : {
                  tilt: pose.lean,
                  lookAt: {
                    x: stands.x + Math.sin(next.facing + pose.look.yaw) * LOOK_M,
                    y: LOOK_HEIGHT_M + pose.lift + Math.tan(pose.look.pitch) * LOOK_M,
                    z: stands.z + Math.cos(next.facing + pose.look.yaw) * LOOK_M,
                  },
                }),
          };

    /* The camera is bolted to the car (`chase.ts`); this is where the rest of the scene looks for him. */
    focusRef.current[0] = next.x;
    focusRef.current[1] = DRIVE_VIEW.aimHeightM;
    focusRef.current[2] = next.z;
    driveView.speedMps = next.speedMps;
    Object.assign(driveView.car, {
      x: next.x,
      z: next.z,
      facing: next.facing,
      length: kind.length,
      width: kind.width,
      /* Body, cabin and the air under it; on two wheels, him. */
      height: kind.wheels === 2 ? 1.8 : vehicleTopM(kind),
    });
    /* The over-the-shoulder view follows this; driving, the shoulder is the
       car's. A camera still pinned to the raccoon's last heading on foot
       would frame the side of the car all the way down the Row. */
    playerFacing.radians = next.facing;

    viewerRef.current.x = next.x;
    viewerRef.current.z = next.z;
    /* The whole body, not its middle: the van behind stops at the bumper. */
    walkersRef.current = bodySpots(next, kind);

    reportDrive({
      vehicleId: vehicle.vehicleId,
      kindId: vehicle.kindId,
      x: next.x,
      z: next.z,
      heading: next.facing,
      speedMps: next.speedMps,
      road: roadAt(MARKET_ROW_LAYOUT, next.x, next.z, next.facing),
    });

    perfStats.x = next.x;
    perfStats.z = next.z;
    perfStats.driveSpeedMps = next.speedMps;
    perfStats.driveFacing = next.facing;
    perfStats.driveCoveredM = next.coveredM;
    const stopped = isParked(next);
    stoppedRef.current = stopped;
    perfStats.driveParked = stopped ? 1 : 0;
  }, -2);

  return null;
}
