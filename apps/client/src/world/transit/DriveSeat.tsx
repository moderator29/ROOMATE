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
  DRIVE_VIEW,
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
import { useDriving, type DrivableVehicle } from '../../state/driving.ts';
import type { Ride } from '../../scene/LocalPlayer.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { seatFrameOf, worldOf } from '../vehicles/seat.ts';
import { seatRest } from '../vehicles/hero/ride.ts';
import { characterSpots } from '../presence/characterSpots.ts';
import { reportDrivenCar, soundDrivenHorn } from '../presence/drivenCar.ts';
import { vehicleFootprints } from '../presence/vehicleFootprints.ts';
import { playSound } from '../../audio/bus.ts';
import { leaveTheWheel } from './driverSeat.ts';
import { poseRider, riderPoints, rides } from './riderPose.ts';
import { bumpSound } from './bumps.ts';
import { nextGetInGag, playGetInGag, type GetInGag } from './getInGag.ts';
import { wheelGrip } from '../vehicles/hero/wheelGrip.ts';
import { endDrive, reportDrive, roadAt } from './driveNav.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { drivePace } from './driveBench.ts';
import { heroGetIn, heroGetOut } from './heroBeats.ts';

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
  /* Seconds since he started getting out, and the beats already sounded. */
  const leaving = useRef(0);
  const heard = useRef(new Set<string>());
  const state = useRef<DriveState>(parkedAt(vehicle.x, vehicle.z, vehicle.facing));
  /* How far the wheels have turned: the metres covered over the radius. A
     picture of the drive rather than part of it, so it is not in the sim. */
  const spin = useRef(0);
  /* Seconds since he got in: the climb in plays before the hands go to the wheel. */
  const seated = useRef(0);
  /* How far ahead the camera is looking, eased, so pulling away does not
     throw the lens up the road and stopping does not snatch it back. */
  const lead = useRef(0);
  /* Read in the frame loop without making the drive re-render on a press. */
  const brakeRef = useRef(braking);
  brakeRef.current = braking;
  const hourRef = useRef(hour);
  hourRef.current = hour;
  /* The body on its springs, eased; and how long somebody has held it up. */
  const body = useRef<Springs>(AT_REST_ON_SPRINGS);
  const grip = useMemo(() => [new Vector3(), new Vector3()] as const, []);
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
    lead.current = 0;
    seated.current = 0;
    leaving.current = 0;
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
    return () => {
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
      endDrive();
    },
    [park, vehicle.vehicleId, day, drivenRef, rideRef],
  );

  /* Before everything that draws from it: the car, then him in it, then the lens. */
  useFrame((_, delta) => {
    const seconds = Math.min(delta, DRIVE_FEEL.frameMaxSeconds) * drivePace();
    seated.current += delta;
    const out = stageRef.current === 'out';
    if (out) leaving.current += delta;
    /* The hero car's beats: climb in, belt, key; and belt off, door, out. */
    const beats = hero ? (out ? heroGetOut(leaving.current) : heroGetIn(seated.current)) : null;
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
    for (let step = 0; step < steps; step += 1) {
      const from = state.current;
      asked = stickToDrive(stick, from, brakeRef.current || out);
      const among = stepDriveAmong(from, asked, kind, dt, world);
      if (among.bump !== null) {
        const cue = bumpSound(among.bump);
        playSound(cue.sound, cue.options);
        perfStats.driveBumps += 1;
        body.current = kickSprings(body.current, among.bump, from.speedMps >= 0);
      }
      /* However hard the stick is pushed, nobody on foot is driven through:
         the car stops short of them or is held off their toes (DECISIONS
         92611891). The driver is not in the list, he is in the seat. */
      const past = stepPastPeople(from, among.state, kind, people);
      /* Held up by somebody on foot for long enough, the car says so, once,
         and they hop out of its way (`life/nudge.ts`). */
      const held = past.held && Math.abs(asked.throttle) > 0;
      const waited = stepYieldWait(wait.current, held, dt);
      wait.current = waited.wait;
      if (waited.horn) {
        playSound('hornCar');
        soundDrivenHorn();
      }
      body.current = stepSprings(body.current, leanOf(from, past.state, dt, kind), dt, kind);
      spin.current =
        (spin.current + (past.state.coveredM - from.coveredM) / kind.wheelRadius) % (Math.PI * 2);
      state.current = past.state;
    }
    const next = state.current;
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
    const bounce = body.current.heave + roadShiver(next.coveredM, share);
    driveView.pace = share;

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
        : { hero: { door: beats.door, dash: beats.dash, belted: beats.belted } }),
    };

    /*
     * The driver. The mover goes to the door he will step out of, so letting
     * go of the car puts him beside it rather than wherever he was standing
     * when he got in; the body is lerped onto the seat by the rig's own
     * settle, which is the same move that sits him on a cushion.
     */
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
    const rest: RestFrame =
      saddle ??
      (hero
        ? lifted(heroSeatFrame(next), bounce)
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
    }
    const face = out ? null : playGetInGag(gag.current, seated.current);
    rideRef.current =
      beats === null
        ? {
            x: door.x,
            z: door.z,
            facing: next.facing,
            rest,
            ...(rider === null ? {} : { grip: rider.grip, feet: rider.feet, tilt: roll }),
          }
        : { x: door.x, z: door.z, facing: next.facing, rest, clip: beats.clip, face, grip: held };

    /*
     * The camera. It aims at the cabin and runs ahead of it in proportion to
     * the speed, which is what makes a drive read as going somewhere; the
     * lead eases, so the lens never snaps. `docs/FEEL.md` §7: the raccoon is
     * never lost — he is in the cabin the aim is on.
     */
    const wanted =
      Math.sign(next.speedMps) *
      Math.min(DRIVE_VIEW.leadMaxM, Math.abs(next.speedMps) * DRIVE_VIEW.leadSeconds) *
      share;
    lead.current +=
      (wanted - lead.current) * (1 - Math.exp((-seconds * 1000) / DRIVE_VIEW.leadEaseMs));
    focusRef.current[0] = next.x + Math.sin(next.facing) * lead.current;
    focusRef.current[1] = DRIVE_VIEW.aimHeightM;
    focusRef.current[2] = next.z + Math.cos(next.facing) * lead.current;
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
