/**
 * The three-quarter camera from BUILD_SPEC "Player controller, camera and
 * input", matching the references: well above head height, looking down at
 * the flat from one corner so the near walls fall away and the room reads at
 * a glance.
 *
 * The camera never cuts. It sits somewhere on the zoom ladder in
 * `cameraLadder.ts` — close-up, room, and the building, neighbourhood and
 * city above them once there is a world to see from up there — and a pinch
 * or a wheel moves it along that ladder continuously. When the fingers come
 * off it eases onto the nearest stop. Below the close-up is the detail
 * range, which has no stop: a player who pinches right in to watch a chore
 * keeps the framing they chose.
 *
 * On top of that sit two smaller moves: a soft deadzone, so a step does not
 * shove the whole room, and a hand's breadth of push-in while a chore runs.
 * Whatever they add up to, the distance is held above the flat's walls, so
 * the lens never ends up inside one.
 */

import { useCallback, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import {
  CAMERA,
  CAMERA_FEEL,
  CAMERA_ZOOM,
  ladderIndexOf,
  ZOOM_LEVEL,
  type CameraZoom,
} from '@roomate/content';
import { useZoomGesture } from '../input/useZoomGesture.ts';
import { clampPosition, settleAt } from '../input/zoomGesture.ts';
import { useGameStore } from '../game/store.ts';
import { perfStats } from '../perf/stats.ts';
import { useProfile } from '../state/profile.ts';
import {
  cameraOffset,
  clampDistance,
  distanceForAspect,
  farPlaneFor,
  followFraction,
  pitchForAspect,
} from './cameraFraming.ts';
import { framingAt, readableCeiling } from './cameraLadder.ts';
import { cameraView, setCameraLevel, topReachableIndex } from './cameraView.ts';
import { PlayerLocator } from './PlayerLocator.tsx';
import './worldMarks.css';

/**
 * How long after the last pinch or notch the camera waits before easing onto
 * the nearest stop, in milliseconds. Long enough that a wheel spun in steps
 * reads as one gesture.
 */
const SETTLE_AFTER_MS = 220;

/**
 * How visible the marks over the world — nameplates, the pips on things in
 * reach — are at a given point on the ladder. Full at the close-up, gone by
 * the room stop, where the whole flat is in frame and every mark in it lands
 * in the same band of a phone screen. `worldMarks.css` is the other half.
 */
export function worldMarkOpacity(position: number): number {
  const fade = Math.min(Math.max(position, 0), 1);
  return 1 - fade * fade * (3 - 2 * fade);
}

/** Writes that opacity to the document, but only when it really changes. */
function publishWorldMarks(opacity: number, last: number): number {
  if (Math.abs(opacity - last) < 0.02 && opacity !== 0 && opacity !== 1) return last;
  const root = document.documentElement;
  root.style.setProperty('--world-marks', opacity.toFixed(2));
  root.dataset['worldMarks'] = opacity < 0.02 ? 'off' : 'on';
  return opacity;
}

interface CameraRigProps {
  /** The point on the floor the camera keeps centred. */
  readonly target: readonly [number, number, number];
  /** A moving target read every frame; wins over `target` when given. */
  readonly targetRef?: { readonly current: readonly [number, number, number] } | undefined;
  /** Overrides the distance worked out from the viewport. */
  readonly distance?: number | undefined;
  /**
   * Close for playing, wide for reading the whole flat: the first two stops
   * of the ladder, named. Changing it eases the camera out or in; it never
   * cuts, and the player can pinch away from it afterwards.
   */
  readonly zoom?: CameraZoom;
  /** Dev only: look straight down, to check the plan against the data. */
  readonly plan?: boolean;
}

export function CameraRig({
  target,
  targetRef,
  distance,
  zoom = 'close',
  plan = false,
}: CameraRigProps): React.JSX.Element {
  const { camera, size, gl } = useThree();
  const look = useRef(new Vector3(target[0], target[1], target[2]));
  const desired = useRef(new Vector3());
  const wantedPoint = useRef(new Vector3());

  // The dev views frame themselves and must not drift: a fixed distance or
  // the plan view turns the ladder, the slack and the push-in off.
  const manual = distance !== undefined || plan;

  /**
   * The ceiling the player's pinch is held under: the lower of what the world
   * has to show and what this screen can keep the raccoon readable at. It is
   * recomputed every frame — the window can be resized and the ladder's pitch
   * changes with it — and read through a ref, because the gesture listeners
   * are set up once and must not be rebuilt on a rotation.
   */
  const ceiling = useRef(topReachableIndex());
  const top = useCallback(() => (manual ? 0 : ceiling.current), [manual]);
  const gesture = useZoomGesture(gl.domElement, top, !manual);
  /** Where the camera actually is on the ladder, easing towards the player's. */
  const easedPosition = useRef(ladderIndexOf(ZOOM_LEVEL[zoom]));
  /** The `zoom` prop as it was last seen, so a change commands a move. */
  const lastZoom = useRef<CameraZoom | null>(null);
  /** The distance in use while a caller overrides it. */
  const easedDistance = useRef<number | null>(null);
  /** The push-in while a chore runs, eased in and out. */
  const easedPush = useRef(1);
  /** The last world-mark opacity written to the document. */
  const marks = useRef(1);

  const reducedMotion = useProfile((s) => s.settings.reducedMotion);
  // One re-render when a chore starts and one when it ends, not one a tick.
  const interacting = useGameStore((s) => s.action !== null);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const t = targetRef?.current ?? target;

    // A caller naming close or wide is commanding a stop: the player's own
    // position follows it, and they can pinch away from it afterwards.
    if (lastZoom.current !== zoom) {
      lastZoom.current = zoom;
      gesture.current.position = ladderIndexOf(ZOOM_LEVEL[zoom]);
      gesture.current.movedAt = 0;
    }

    let framed: number;
    let pitch: number;
    if (manual) {
      const wanted = distance ?? distanceForAspect(aspect, CAMERA_ZOOM[zoom]);
      if (easedDistance.current === null) easedDistance.current = wanted;
      const ease = 1 - Math.exp((-delta * 1000) / CAMERA.zoomEaseMs);
      easedDistance.current += (wanted - easedDistance.current) * ease;
      framed = easedDistance.current;
      pitch = plan ? 89 : pitchForAspect(aspect);
    } else {
      // Where the climb has to stop so the raccoon is never lost. Worked out
      // before the gesture is read, so a pinch already past it is brought
      // back rather than held out there for a frame.
      ceiling.current = Math.min(topReachableIndex(), readableCeiling(aspect, size.height));
      // Settle onto the nearest stop a moment after the player stops moving,
      // unless they have pinched into the detail range, which has no stop.
      const held = gesture.current;
      const resting = !held.gesturing && performance.now() - held.movedAt > SETTLE_AFTER_MS;
      // A pinch may be held anywhere under the ceiling, but it settles on a
      // whole stop: the last one that still fits, never part way onto a
      // framing nothing is named after.
      const wantedPosition = resting
        ? settleAt(held.position, Math.floor(ceiling.current))
        : clampPosition(held.position, ceiling.current);
      const easeMs =
        resting && !reducedMotion ? CAMERA_FEEL.ladderSettleMs : CAMERA_FEEL.zoomGestureEaseMs;
      const ease = 1 - Math.exp((-delta * 1000) / easeMs);
      easedPosition.current += (wantedPosition - easedPosition.current) * ease;
      // Once it has arrived, the player's own position is the stop, so the
      // next pinch starts from where the camera really is.
      if (resting && Math.abs(easedPosition.current - wantedPosition) < 0.005) {
        easedPosition.current = wantedPosition;
        held.position = wantedPosition;
      }

      const framing = framingAt(easedPosition.current, aspect);
      setCameraLevel(framing.level);
      marks.current = publishWorldMarks(worldMarkOpacity(easedPosition.current), marks.current);

      const pushWanted = interacting && !reducedMotion ? CAMERA_FEEL.interactionPush : 1;
      const pushEase = 1 - Math.exp((-delta * 1000) / CAMERA_FEEL.interactionPushMs);
      easedPush.current += (pushWanted - easedPush.current) * pushEase;

      pitch = framing.pitch;
      framed = clampDistance(framing.distance * easedPush.current, pitch, t[1], size.height);
    }

    // Frame-rate independent easing: the same smoothing time whether the
    // phone is managing 30 fps or 60.
    const ease = 1 - Math.exp((-delta * 1000) / CAMERA.smoothingMs);
    wantedPoint.current.set(t[0], t[1], t[2]);
    // A soft deadzone: small steps do not shove the room about, a real walk
    // takes the camera with it. The dev tools aim at a fixed point, so they
    // skip the slack and go straight there.
    const slack = manual
      ? 1
      : followFraction(
          wantedPoint.current.distanceTo(look.current),
          CAMERA_FEEL.deadzone,
          CAMERA_FEEL.deadzoneFalloff,
        );
    // The far plane follows the ladder, so climbing above the building does
    // not clip the world off. It never moves while the camera is in the flat.
    const far = farPlaneFor(framed);
    if ('isPerspectiveCamera' in camera && camera.far !== far) {
      camera.far = far;
      camera.updateProjectionMatrix();
    }

    look.current.lerp(wantedPoint.current, ease * slack);
    desired.current.copy(look.current).add(cameraOffset(framed, pitch));
    camera.position.lerp(desired.current, ease);
    camera.lookAt(look.current);

    // What the world lane reads to decide what to stream, and what the debug
    // read-out and the camera spec check.
    cameraView.position = manual ? 0 : easedPosition.current;
    cameraView.distance = framed;
    cameraView.x = look.current.x;
    cameraView.z = look.current.z;
    perfStats.cameraDistance = framed;
    perfStats.cameraLevel = cameraView.level;
  });

  // The locator rides with the rig rather than with the scene: it is the
  // camera's own answer to its own distance, and mounting it here means the
  // flat and the street both get it without either lane's file changing.
  return <PlayerLocator />;
}
