/**
 * The raccoon this player drives.
 *
 * Movement is predicted here with the same `stepMovement` the server runs, so
 * the stick feels instant while the server stays the authority. The sim is
 * pure, so the prediction and the authoritative result agree given the same
 * input and the same starting state.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector3 as V3 } from 'three';
import type { Vector3 } from 'three';
import { stepMovement, withVehicles, type MoverState, type Obstacles } from '@roomate/sim';
import { MOVEMENT } from '@roomate/content';
import type { CharacterClip, CharacterId, Expression, HandTool } from '@roomate/content';
import type { Outfit } from '@roomate/content';
import { CharacterRig, type Motion } from './CharacterRig.tsx';
import { reportCharacters, useCharacterSource } from '../world/presence/characterSpots.ts';
import { vehicleFootprints } from '../world/presence/vehicleFootprints.ts';
import type { InputSource } from '../input/useInput.ts';
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { playerBody, playerFacing } from './cameraView.ts';
import type { AnimHint } from '@roomate/content';
import type { Gesture, RestFrame } from '@roomate/sim';
import { cancelKnock, stepKnock } from '../game/playerKnock.ts';
import { FLAT_CAST, LOCAL_SPEAKER } from './acting/castActing.ts';
import { nowSeconds } from './face/lipFlap.ts';

/** Never step the sim with a huge delta after a tab has been in the background. */
const MAX_STEP_SECONDS = 1 / 15;

/**
 * What a player riding something writes every frame.
 *
 * Two halves, because they are two different places. `x`, `z` and `facing`
 * are the *mover's*: where the raccoon would be standing if he stepped out
 * now, which is beside the door, so letting go of a vehicle puts him at it
 * rather than back where he climbed in. `rest` is where his *body* is
 * drawn, and the rig eases him onto it with the same settle that sits him
 * on a cushion — so getting into a car is a movement and not a cut.
 */
export interface Ride {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly rest: RestFrame;
  /** What he does in the seat: hands on the wheel, say. Absent: the plain sit. */
  readonly clip?: CharacterClip;
  /** Where his paws close, left then right, in the world: a wheel's rim, a handlebar. */
  readonly grip?: readonly [Vector3, Vector3] | null;
  /** Where his ankles go, left then right, in the world: pegs, pedals, the road. */
  readonly feet?: readonly [Vector3, Vector3] | null;
  /** How far over he is with the bike, radians to the left. */
  readonly tilt?: number;
  /** The face he makes for now; absent, his own. */
  readonly face?: Expression | null;
}

export interface LocalPlayerProps {
  readonly characterId: CharacterId;
  /**
   * Where the raccoon stands. Read at mount, and again on every change of
   * `arrivals`.
   */
  readonly start: MoverState;
  /**
   * Bumped by whoever placed the player: an arrival through a portal, or the
   * shell putting them down at the start of a session.
   *
   * Without it this component reads `start` exactly once and a raccoon can
   * never arrive anywhere — walk out of the front door and the landing draws
   * behind a raccoon still standing in the flat's hall. Counting arrivals
   * rather than watching `start` is deliberate: the mover's own prediction
   * owns the position frame to frame, and an object identity that changed for
   * any other reason would yank the player back to the doormat mid-walk.
   */
  readonly arrivals?: number;
  readonly obstacles: Obstacles;
  readonly input: InputSource;
  /**
   * Called every frame with the predicted state, for the camera and the
   * network, and the seconds the mover was stepped by to reach it: less than
   * the frame took, on a slow machine.
   */
  readonly onMove?: (state: MoverState, steppedSeconds: number) => void;
  /**
   * The clip to hold while the player is part way through an interaction.
   * Null when they are free; movement overrides it either way.
   */
  readonly action?: AnimHint | null;
  /**
   * The cushion, mattress or stool that action puts him on, or null when he
   * does it on his feet. The rig eases him onto it and back off again.
   */
  readonly rest?: RestFrame | null;
  /** The small idle motion the flat has him doing, if any. */
  readonly gesture?: Gesture | null;
  /** The face a game event has put on him (`reactionFace`), or null for his clip's own. */
  readonly expression?: Expression | null;
  /** What this raccoon has on, so a bought cap is on its head in the flat. */
  readonly worn?: Outfit | undefined;
  /**
   * What he has in his paws, front of the bag first. Passed straight to the
   * rig, which hangs the first one off the hand socket: a thing taken off a
   * shelf is visible until it is eaten, put down or stowed.
   */
  readonly carrying?: readonly string[] | undefined;
  /**
   * The vehicle he is in, read every frame, or null when he is on his feet.
   *
   * A ref rather than a prop value: it is written sixty times a second by
   * whatever is driving, and a prop would be sixty renders a second. While
   * it holds something the mover is not stepped at all — a raccoon in a car
   * is not walking, and the stick belongs to the car.
   */
  readonly rideRef?: { readonly current: Ride | null } | undefined;
  /**
   * A named clip he plays standing where he is: cooking at the hob while a
   * pot is on. Null hands the body back to his action and his walk.
   */
  readonly clip?: CharacterClip | null;
  /** What a pick-up has put in his paw (`PICKED_UP`). */
  readonly held?: HandTool | null;
}

/** Vehicles further than this, metres, cannot be walked into this frame. */
const VEHICLE_NEAR_M = 3;

/** A player in a seat is not standing anywhere a vehicle could hit. */
const NOBODY: readonly never[] = [];

export function LocalPlayer({
  characterId,
  start,
  arrivals = 0,
  obstacles,
  input,
  onMove,
  action = null,
  rest = null,
  gesture = null,
  expression = null,
  worn,
  carrying,
  rideRef,
  clip = null,
  held = null,
}: LocalPlayerProps): React.JSX.Element {
  const state = useRef<MoverState>(start);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: start.speed,
    action: null,
    rest: null,
    gesture: null,
  });
  /**
   * Where the rig drew the body, which is not where his feet are once he is
   * sitting on something. Copied into the debug read-out below so the
   * end-to-end specs can tell a raccoon on the cushion from one on the
   * carpet in front of it.
   */
  const body = useMemo(() => ({ x: start.x, y: 0, z: start.z }), [start.x, start.z]);
  /** The arrival already honoured, so a re-render does not re-place anyone. */
  /** Whether the clip on the body is a seat's, so getting out takes it off. */
  const rideClip = useRef(false);
  /** The named clip this last wrote, so it is written only when it changes. */
  const shownClip = useRef<CharacterClip | null>(null);
  /** The event face last written, so the duet's own face is not undone every frame. */
  const shownFace = useRef<Expression | null>(null);
  const placed = useRef(arrivals);
  /* Where he stands, for the traffic to stop short of; nowhere while riding. */
  const presence = useCharacterSource('player');
  const standing = useMemo(() => [motion.current], []);
  const latest = useRef(start);
  latest.current = start;

  useEffect(() => {
    if (placed.current === arrivals) return;
    placed.current = arrivals;
    const at = latest.current;
    // Standing still on arrival, every time: coming out of a lift at the
    // speed you walked into it would read as being shoved out of it.
    state.current = { x: at.x, z: at.z, facing: at.facing, speed: 0 };
    motion.current.x = at.x;
    motion.current.z = at.z;
    motion.current.facing = at.facing;
    motion.current.speed = 0;
    motion.current.action = null;
    motion.current.rest = null;
    onMove?.(state.current, 0);
  }, [arrivals, onMove]);

  /*
   * Behind `?debug=1` only: stand him somewhere, for the camera's measured
   * stills (`tools/dev/shoot-camera.ts`). Nothing a player can reach.
   */
  useEffect(() => {
    if (!debugEnabled()) return undefined;
    const place = (x: number, z: number, facing: number): void => {
      state.current = { x, z, facing, speed: 0 };
    };
    const host = window as unknown as { __roomatePlace?: typeof place };
    host.__roomatePlace = place;
    return () => {
      if (host.__roomatePlace === place) delete host.__roomatePlace;
    };
  }, []);

  /*
   * Ahead of the rig, which is a child and so would run first and draw where
   * he was a frame ago: at the wheel that is a quarter of a metre behind his
   * own seat.
   */
  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_STEP_SECONDS);
    const ride = rideRef?.current ?? null;
    /*
     * Riding, the mover is not stepped: the vehicle owns where he is, and
     * the stick it is reading is the same stick this would be reading. He is
     * put at the door he will step out of, standing still, and the rig is
     * given the seat to settle onto.
     */
    const walked = ride
      ? { x: ride.x, z: ride.z, facing: ride.facing, speed: 0 }
      : stepMovement(
          state.current,
          input.read(),
          dt,
          /* Vehicles are solid too: nobody walks through a car or a van. */
          withVehicles(
            obstacles,
            vehicleFootprints(),
            state.current.x,
            state.current.z,
            MOVEMENT.radius,
            VEHICLE_NEAR_M,
          ),
        );
    /* Knocking at a door: held square to it while the clip runs. */
    if (ride) cancelKnock();
    const knocking = stepKnock(walked, dt);
    const next = knocking ?? walked;
    state.current = next;
    motion.current.x = next.x;
    motion.current.z = next.z;
    motion.current.facing = next.facing;
    motion.current.speed = next.speed;
    // The camera reads this when the player has chosen a view that sits
    // behind the shoulder. One write a frame, no re-render.
    playerFacing.radians = next.facing;
    perfStats.facing = next.facing;
    /* Riding, he is sitting: the rest frame puts him in the seat and the
       sit clip folds him into it. Without the clip he stands in the car and
       his head comes through the roof. */
    motion.current.action = ride ? 'sit' : action;
    motion.current.rest = ride ? ride.rest : rest;
    /* A seat's own clip is the ride's, and goes with it when he gets out. */
    if (ride?.clip !== undefined) {
      motion.current.clip = ride.clip;
      rideClip.current = true;
    } else if (rideClip.current) {
      motion.current.clip = null;
      rideClip.current = false;
    }
    /* Written only when it changes: a duet writes his clip too, and must not be undone. */
    const named = knocking === null ? clip : 'door-knock';
    if (!ride && named !== shownClip.current) {
      motion.current.clip = named;
      shownClip.current = named;
    }
    motion.current.gesture = gesture;
    /* Written only when it changes, like the clip: a duet sets his face too. */
    const face = ride?.face ?? expression;
    if (face !== shownFace.current) {
      motion.current.expression = face;
      shownFace.current = face;
    }
    motion.current.grip = ride?.grip ?? null;
    motion.current.feet = ride?.feet ?? null;
    motion.current.tilt = ride?.tilt ?? 0;
    motion.current.held = held;
    /* His mouth moves with his voice, and he looks at whoever talks to him. */
    FLAT_CAST.act(LOCAL_SPEAKER, motion.current, nowSeconds());
    reportCharacters(presence, ride ? NOBODY : standing);
    onMove?.(next, dt);
  }, -1);

  const probeScene = useThree((st) => st.scene);
  useEffect(() => {
    (window as any).__scene = probeScene;
    (window as any).__sweep = (backs: number[], ups: number[], sides: number[], lifts: number[]) => {
      probeScene.updateMatrixWorld(true);
      const car = probeScene.getObjectByName('street-hero-cars')!;
      const solid: any[] = [];
      car.traverse((o: any) => { if (!o.isMesh || o.isSkinnedMesh) return; for (let u = o; u; u = u.parent) if (!u.visible) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.transparent || m.opacity < 0.9) return; solid.push(o); });
      const p = perfStats as any; const f = p.driveFacing; const fx = Math.sin(f), fz = Math.cos(f);
      const head: any[] = []; let top = -9; const all: any[] = []; const v = new V3();
      probeScene.traverse((o: any) => { if (!o.isSkinnedMesh) return; for (let u = o; u; u = u.parent) if (!u.visible) return;
        o.getWorldPosition(v); if (Math.hypot(v.x - body.x, v.z - body.z) > 0.9) return;
        const n = o.geometry.getAttribute('position').count; const step = Math.max(1, Math.floor(n / 1500));
        for (let i = 0; i < n; i += step) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); all.push(v.clone()); top = Math.max(top, v.y); } });
      for (const q of all) if (q.y > top - 0.42) head.push(q);
      const pick = head.filter((_, i) => i % Math.max(1, Math.floor(head.length / 60)) === 0);
      const rel = (q: any) => [ (q.x - p.x) * fz - (q.z - p.z) * fx, q.y, (q.x - p.x) * fx + (q.z - p.z) * fz ];
      const box = [0, 1, 2].map((k) => [Math.min(...head.map((q) => rel(q)[k]!)), Math.max(...head.map((q) => rel(q)[k]!))]);
      const ray = new Raycaster(); const rows: any[] = [];
      for (const b of backs) for (const h of ups) for (const s0 of sides) for (const lift of lifts) {
        const eye = new V3(p.x - fx * b + fz * s0, h, p.z - fz * b - fx * s0); let seen = 0; const by: any = {};
        for (const q of pick) { const to = q.clone(); to.y += lift; const span = eye.distanceTo(to); ray.set(eye, to.sub(eye).normalize()); ray.far = span - 0.02;
          const hit = ray.intersectObjects(solid, false)[0]; if (!hit) seen++; else { const name = hit.object.name + '@' + (hit.point.y / 1.1).toFixed(1) + ',' + ((((hit.point.x - p.x) * fx + (hit.point.z - p.z) * fz)) / 1.1).toFixed(1); by[name] = (by[name] ?? 0) + 1; } }
        rows.push([b, h, s0, lift, +(seen / pick.length).toFixed(2), Object.entries(by).sort((x: any, y: any) => y[1] - x[1]).slice(0, 3).map((e: any) => e.join(':')).join(' ')]); }
      return { top, box, n: pick.length, solids: solid.length, rows };
    };
  }, [probeScene, body]);

  /* After the rig has placed him: read any sooner, this is where he was a frame ago. */
  useFrame(() => {
    playerBody.x = body.x;
    playerBody.y = body.y;
    playerBody.z = body.z;
    playerBody.speed = state.current.speed;
    playerBody.stamp += 1;
    perfStats.bodyX = body.x;
    perfStats.bodyY = body.y;
    perfStats.bodyZ = body.z;
  });

  return (
    <CharacterRig
      characterId={characterId}
      motion={motion}
      worn={worn}
      carrying={carrying}
      body={body}
      player
      makesWay
    />
  );
}
