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
import { DRIVE_VIEW, HERO_CAR, collectionModelForKind, vehicleKind } from '@roomate/content';
import {
  isParked,
  parkedAt,
  seatHeight,
  seatSpot,
  exitSpot,
  corridorGap,
  stepDriveClear,
  stopShort,
  topSpeedOf,
  type DriveInput,
  type DriveState,
  type Obstacles,
  type RestFrame,
} from '@roomate/sim';
import type { InputSource } from '../../input/useInput.ts';
import { playerFacing } from '../../scene/cameraView.ts';
import { perfStats } from '../../perf/stats.ts';
import { useDriving, type DrivableVehicle } from '../../state/driving.ts';
import type { Ride } from '../../scene/LocalPlayer.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { seatFrameOf, worldOf } from '../vehicles/seat.ts';
import { seatRest } from '../vehicles/hero/ride.ts';
import { characterSpots } from '../presence/characterSpots.ts';
import { playSound } from '../../audio/bus.ts';
import { driveNow, feedDrive } from '../../nav/driveFeed.ts';
import { heroGetIn, heroGetOut } from './heroBeats.ts';

/** A tab that was hidden must not teleport a car down the street. */
const MAX_STEP_SECONDS = 1 / 15;

export interface DriveSeatProps {
  readonly vehicle: DrivableVehicle;
  /** The same stick the raccoon walks on. While driving it steers. */
  readonly input: InputSource;
  /** The buildings. A car cannot be driven through one. */
  readonly obstacles: Obstacles;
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

/**
 * The stick, as a car reads it.
 *
 * The stick is already in world metres by the time it gets here — the
 * camera's bearing is taken out of it in `useInput` — so this is two dot
 * products: how much of the push is the way the nose points, and how much
 * of it is to one side. Pointing where you want to go is the only scheme
 * that works with one thumb and a camera that swings; a fixed "up is
 * accelerate" needs a wheel and a second thumb.
 */
export function driveInputFrom(
  stick: { readonly x: number; readonly z: number },
  facing: number,
  brake: boolean,
): DriveInput {
  const along = { x: Math.sin(facing), z: Math.cos(facing) };
  const right = { x: Math.cos(facing), z: -Math.sin(facing) };
  return {
    throttle: stick.x * along.x + stick.z * along.z,
    steer: stick.x * right.x + stick.z * right.z,
    brake,
  };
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

export function DriveSeat({
  vehicle,
  input,
  obstacles,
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

  /* A fresh vehicle is a fresh drive: getting out of one and into another
     must not inherit the first one's speed. */
  useEffect(() => {
    state.current = parkedAt(vehicle.x, vehicle.z, vehicle.facing);
    spin.current = 0;
    lead.current = 0;
    seated.current = 0;
    leaving.current = 0;
    heard.current = new Set();
  }, [vehicle.vehicleId, vehicle.x, vehicle.z, vehicle.facing]);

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
      park(vehicle.vehicleId, { x: last.x, z: last.z, facing: last.facing });
      drivenRef.current = null;
      rideRef.current = null;
      feedDrive({ ...driveNow(), driving: false, speedMps: 0 });
    },
    [park, vehicle.vehicleId, drivenRef, rideRef],
  );

  useFrame((_, delta) => {
    const seconds = Math.min(delta, MAX_STEP_SECONDS);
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
    const stick = beats === null || (beats.ready && !out) ? input.read(seconds) : { x: 0, z: 0 };
    const asked = driveInputFrom(stick, state.current.facing, brakeRef.current || out);
    const free = stepDriveClear(state.current, asked, kind, seconds, obstacles);
    /* However hard the stick is pushed, the car stops short of anybody in
       its path (DECISIONS 92611891): the driver is not in the list, he is
       in the seat. */
    const gap = corridorGap(
      {
        x: state.current.x,
        z: state.current.z,
        facing: state.current.facing,
        length: kind.length,
        width: kind.width,
        speedMps: free.speedMps,
      },
      characterSpots(),
    );
    const next = stopShort(state.current, free, gap);
    const rolled = next.coveredM - state.current.coveredM;
    state.current = next;
    feedDrive({
      driving: true,
      x: next.x,
      z: next.z,
      heading: next.facing,
      speedMps: next.speedMps,
    });
    spin.current = (spin.current + rolled / kind.wheelRadius) % (Math.PI * 2);

    /* The car, in the fleet's spare slot. */
    drivenRef.current = {
      x: next.x,
      z: next.z,
      facing: next.facing,
      kindId: vehicle.kindId,
      colour: vehicle.colour,
      spin: spin.current,
      steer: next.steer,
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
    const rest: RestFrame = hero
      ? heroSeatFrame(next)
      : model === undefined
        ? {
            origin: { x: seat.x, y: seatHeight(kind) - DRIVE_VIEW.seatDropM, z: seat.z },
            head: { x: seat.x, z: seat.z },
            facing: next.facing,
            pose: 'sit',
          }
        : seatFrameOf(model, next);
    rideRef.current =
      beats === null
        ? { x: door.x, z: door.z, facing: next.facing, rest }
        : { x: door.x, z: door.z, facing: next.facing, rest, clip: beats.clip };

    /*
     * The camera. It aims at the cabin and runs ahead of it in proportion to
     * the speed, which is what makes a drive read as going somewhere; the
     * lead eases, so the lens never snaps. `docs/FEEL.md` §7: the raccoon is
     * never lost — he is in the cabin the aim is on.
     */
    const share = Math.min(1, Math.abs(next.speedMps) / Math.max(topSpeedOf(kind), 0.001));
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
    walkersRef.current = [{ x: next.x, z: next.z }];

    perfStats.x = next.x;
    perfStats.z = next.z;
    perfStats.driveSpeedMps = next.speedMps;
    const stopped = isParked(next);
    stoppedRef.current = stopped;
    perfStats.driveParked = stopped ? 1 : 0;
  });

  return null;
}
