/**
 * The one camera rig every scene uses (VISUAL-REBOOT §2.1, 15 December).
 *
 * - Out of doors, a chase camera: behind and a little above the raccoon,
 *   on a spring arm that pulls in before a building and eases back out,
 *   with the horizon in frame (`CAMERA_STREET`).
 * - Indoors, a low three-quarter camera inside the room, under the ceiling,
 *   30 to 40 degrees down (`CAMERA_INDOOR`). Its arm is held under the ceiling
 *   (`camera/indoorArm.ts`) and may reach outside the flat; any wall between
 *   it and him fades away (`camera/wallFade.ts`), with what hangs on it, and
 *   furniture in the way goes to a ghost (`camera/foregroundFade.ts`).
 * - The old high three-quarter view is kept for the map stops only (the
 *   building stop and up). Climbing to it blends from the low camera.
 * - Drag to orbit, anywhere on the world (`input/useOrbitDrag.ts`); pinch
 *   or the wheel to zoom along the ladder.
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

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector3, type Camera, type Mesh, type Object3D, type SkinnedMesh } from 'three';
import {
  CAMERA,
  CAMERA_ARRIVAL,
  CAMERA_FEEL,
  CAMERA_INDOOR,
  CAMERA_ORBIT,
  CAMERA_READABILITY,
  CAMERA_SPEAKER,
  CAMERA_STREET,
  CAMERA_VIEWS,
  CAMERA_ZOOM,
  ROOM_FRAME,
  INTERIOR_KIT,
  ZOOM_LEVEL,
  ladderIndexOf,
  type CameraLevel,
  type CameraViewId,
  type CameraZoom,
} from '@roomate/content';
import { clearCameraFraction, outFromWall, type CameraBlocker } from '@roomate/world';
import { useZoomGesture } from '../input/useZoomGesture.ts';
import { useOrbitDrag } from '../input/useOrbitDrag.ts';
import { orbitReturn, sinceHisTurn } from '../input/orbitGesture.ts';
import { connectedPads, PadMachine } from '../input/gamepad.ts';
import { padCamera } from '../input/padCamera.ts';
import { inputSuspended, onRest } from '../input/lifecycle.ts';
import { armAt, indoorArm } from './camera/indoorArm.ts';
import { wallFadeAt, wallFadeUniforms } from './camera/wallFade.ts';
import { PIECE_ATTRIBUTE, pieceSolid } from './camera/pieceTable.ts';
import { keepForeground, stepForegroundFade, type Standing } from './camera/foregroundFade.ts';
import { rememberedZoom, rememberZoom } from './camera/zoomMemory.ts';
import {
  type ArrivalClock,
  firstHold,
  firstTurn,
  stepArrival,
  takesFirstLook,
  ARRIVAL_CUT,
} from './camera/arrival.ts';
import { bearingBehind, putDown } from './camera/arriveBehind.ts';
import { type HallFloor, insideHall } from './camera/insideHall.ts';
import { RideStage } from './camera/rideLens.ts';
import { newWatch, speaking, watchSpeaker, type SpeakerWatch } from './camera/speakerTurn.ts';
import {
  arriveHeading,
  followRide,
  stepHeading,
  type OutdoorWays,
  type StreetHeading,
} from './camera/streetHeading.ts';
import { useDriving } from '../state/driving.ts';
import { playerLoading } from '../perf/playerFirst.ts';
import { roomInSight, useWorldLoad } from '../perf/worldLoad.ts';
import { clampPosition, restAt } from '../input/zoomGesture.ts';
import { useGameStore } from '../game/store.ts';
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { cameraStep, holdable } from '../perf/stillMoment.ts';
import { useNetStore } from '../net/store.ts';
import { holdsSim, usePause } from '../state/pause.ts';
import { useProfile } from '../state/profile.ts';
import {
  cameraOffset,
  clampDistance,
  distanceForAspect,
  farPlaneFor,
  easeTo,
  followTo,
  indoorLens,
  pitchForAspect,
  turnTowards,
  type Turning,
} from './cameraFraming.ts';
import {
  STREET_REST,
  framingAt,
  readableCeiling,
  restingIndex,
  streetFramingAt,
} from './cameraLadder.ts';
import {
  cameraView,
  playerBody,
  playerFacing,
  setCameraLevel,
  topReachableIndex,
  lensStands,
} from './cameraView.ts';
import {
  ceilingAt,
  keepRoomInFrame,
  roomBoundsAt,
  roomFitScale,
  type RoomSpan,
} from './roomFrame.ts';
import { useCameraDirector } from './cameraDirector.ts';
import { roomShare } from './roomShare.ts';
import { PlayerLocator } from './PlayerLocator.tsx';
import { registerPlayCamera } from './nearFade.ts';
import './worldMarks.css';

/**
 * How visible the marks over the world — nameplates, the pips on things in
 * reach — are at a given point on the ladder. Full at the close-up, gone by
 * the room stop, where the whole flat is in frame and every mark in it lands
 * in the same band of a phone screen. `worldMarks.css` is the other half.
 */
/**
 * Where a commanded level comes to rest. Indoors, the stop it names. Out of
 * doors, a scene's named zoom always rests on the low street camera; a view
 * the player picks in Settings keeps the whole-place view or higher if that
 * is what it names.
 */
function restFor(level: CameraLevel, outdoors: boolean, chosen = false): number {
  const index = restingIndex(level);
  if (!outdoors) return index;
  return chosen && index >= ladderIndexOf('building') ? index : STREET_REST;
}

/**
 * How much of the indoor framing is the low camera: all of it up to its
 * widest (`CAMERA_INDOOR.wideEnd`, a little past the room stop), none of it
 * from the building stop (the map) up, eased between.
 */
export function lowCameraShare(position: number): number {
  const wide = CAMERA_INDOOR.wideEnd;
  const building = ladderIndexOf('building');
  const t = Math.min(1, Math.max(0, (building - position) / Math.max(building - wide, 1e-6)));
  return t * t * (3 - 2 * t);
}

/** Behind `?debug=1` only: `camfade=0` leaves furniture alone, for a before and after of its cost. */
const FADE_OFF =
  typeof window !== 'undefined' &&
  debugEnabled() &&
  new URLSearchParams(window.location.search).get('camfade') === '0';
/** Behind `?debug=1` only: `arrive=0` leaves out the first look, so a measured still is not taken part way round it. */
const ARRIVE_OFF =
  typeof window !== 'undefined' &&
  debugEnabled() &&
  new URLSearchParams(window.location.search).get('arrive') === '0';
/**
 * Behind `?debug=1` only: `rest=0.25`, or `__roomateShare(0.25)` while it
 * runs, frames him at that share of the screen at rest, to measure one
 * preset against another.
 */
let restAs =
  typeof window !== 'undefined' && debugEnabled()
    ? ((): number | null => {
        const asked = Number(new URLSearchParams(window.location.search).get('rest') ?? 'NaN');
        return Number.isFinite(asked) && asked > 0.05 && asked < 0.9 ? asked : null;
      })()
    : null;
const corner = new Vector3();
const NO_BLOCKERS: readonly CameraBlocker[] = [];
/* Reused every frame: the lens and the point it watches, for the furniture fade. */
const fadeEye: [number, number, number] = [0, 0, 0];
const fadeFocus: [number, number, number] = [0, 0, 0];

/**
 * The raccoon's box on screen, in CSS pixels: the eight corners of the space
 * he stands in, put through the camera. For the measured shooter only.
 */
function measureBox(
  camera: Camera,
  x: number,
  z: number,
  width: number,
  height: number,
  into: { left: number; top: number; right: number; bottom: number },
): void {
  const half = CAMERA_READABILITY.characterHeight * 0.22;
  into.left = Number.POSITIVE_INFINITY;
  into.top = Number.POSITIVE_INFINITY;
  into.right = Number.NEGATIVE_INFINITY;
  into.bottom = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < 8; i += 1) {
    corner
      .set(
        x + (i & 1 ? half : -half),
        i & 2 ? CAMERA_READABILITY.characterHeight : 0,
        z + (i & 4 ? half : -half),
      )
      .project(camera);
    const px = (corner.x * 0.5 + 0.5) * width;
    const py = (-corner.y * 0.5 + 0.5) * height;
    into.left = Math.min(into.left, px);
    into.right = Math.max(into.right, px);
    into.top = Math.min(into.top, py);
    into.bottom = Math.max(into.bottom, py);
  }
}

/** Whether the player can see the world this frame: the loading card and the curtain are off it, and he is drawn. */
function inView(): boolean {
  return !playerLoading() && roomInSight();
}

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
  /** A held pitch in degrees, for a still view: the lower interior camera while Systems' rig lands. */
  readonly pitch?: number;
  /**
   * True inside a place with walls on it.
   *
   * The flat's walls are modelled and cut for one fixed compass bearing —
   * the near two are low and the far two are full height — so a camera that
   * swings round behind the raccoon ends up outside the building looking at
   * the back of a wall. Out in the city there is nothing to be outside of.
   * So the camera views that follow the player's facing only do it where
   * this is false, and indoors they are a shallower, closer three-quarter.
   */
  readonly indoors?: boolean;
  /** Under the sky on a room's camera (Fern Close): he is seen from behind at once. */
  readonly openAir?: boolean;
  /** Somebody's home (`isHomeInterior`): coming in, he is shown his own face first. */
  readonly home?: boolean;
  /**
   * The buildings the lens has to stay out of, outdoors.
   *
   * Indoors the height clamp is enough: the flat's walls are a known height
   * and a camera above them is clear of all of them. A street is six-storey
   * blocks on both sides at a fixed bearing, so walking to the wrong end of
   * a pavement put the lens inside a facade and the frame became a wall.
   * Given these, the camera comes in to the last point it can still see the
   * raccoon from, and eases back out again the moment the way is clear.
   */
  readonly blockers?: readonly CameraBlocker[] | undefined;
  /**
   * Outdoors, the streets and squares of the place: the view runs along the
   * one he is on (`camera/streetHeading.ts`). Left out, it is all open ground.
   */
  readonly ways?: OutdoorWays | undefined;
  /**
   * Indoors, the rooms of the place: the aim slides back from an outside
   * wall so the frame is the room he is in, not the facade past it
   * (`roomFrame.ts`).
   */
  readonly rooms?: readonly RoomSpan[] | undefined;
  /** Indoors, how high the ceiling is, in metres: the lens stays under it. */
  readonly ceilingY?: number | undefined;
  /** Indoors, how big the floor is: the first look is taken along it (`camera/arrival.ts`). */
  readonly floor?: HallFloor | undefined;
  /** Indoors, the pieces that do not fade for the lens, drawn by the place and not by the kit (`camera/unfading.ts`). */
  readonly solids?: readonly Standing[] | undefined;
  /** Indoors, the walls are the hall's own and do not fade: the lens stays inside them (`camera/insideHall.ts`). */
  readonly hall?: boolean;
}

export function CameraRig({
  target,
  targetRef,
  distance,
  zoom = 'close',
  plan = false,
  pitch: heldPitch,
  indoors = false,
  openAir = false,
  home = false,
  blockers,
  ways,
  rooms,
  ceilingY = INTERIOR_KIT.ceiling,
  floor,
  solids,
  hall = false,
}: CameraRigProps): React.JSX.Element {
  const { camera, size, gl } = useThree();
  /* The player's camera: while it runs, a body in its way may fade (`nearFade.ts`). */
  useEffect(() => registerPlayCamera(), []);
  /*
   * Behind `?debug=1` only: every skinned mesh in the scene, where it is and
   * whether anything is hiding it. For a body that is in the game and not on
   * screen: elsewhere, switched off up its parents, or see-through.
   */
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    if (!debugEnabled()) return undefined;
    const at = new Vector3();
    const skins = (): unknown[] => {
      const rows: unknown[] = [];
      scene.traverse((child) => {
        if (!(child as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
        const mesh = child as Mesh;
        const hiddenBy: string[] = [];
        let owner = '';
        for (let up: Object3D | null = mesh; up !== null; up = up.parent) {
          if (!up.visible) hiddenBy.push(up.name || up.type);
          if (up.name !== '' && up.parent !== null) owner = up.name;
        }
        mesh.getWorldPosition(at);
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        rows.push({
          mesh: mesh.name,
          owner,
          at: [at.x, at.y, at.z].map((n) => Math.round(n * 100) / 100),
          hiddenBy,
          materials: materials.map((m) => ({
            opacity: m.opacity,
            transparent: m.transparent,
            visible: m.visible,
            clips: m.clippingPlanes?.length ?? 0,
          })),
        });
      });
      return rows;
    };
    /*
     * The player's raccoon as it is really drawn: every third vertex of the
     * skinned meshes standing where his body is, posed, put through the
     * camera. The rig's own `playerBox` is a box of the height a raccoon is
     * meant to be; a box round the posed body would count his tail's reach
     * toward the lens as height. This is his outline on the glass.
     */
    const point = new Vector3();
    const drawn = (): {
      left: number;
      top: number;
      right: number;
      bottom: number;
      metres: number;
    } | null => {
      scene.updateMatrixWorld();
      const out = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity, metres: 0 };
      let low = Infinity;
      let high = -Infinity;
      scene.traverse((child) => {
        if (!(child as { isSkinnedMesh?: boolean }).isSkinnedMesh) return;
        const mesh = child as SkinnedMesh;
        for (let up: Object3D | null = mesh; up !== null; up = up.parent) if (!up.visible) return;
        mesh.getWorldPosition(point);
        if (Math.hypot(point.x - playerBody.x, point.z - playerBody.z) > 0.9) return;
        const count = mesh.geometry.getAttribute('position').count;
        for (let i = 0; i < count; i += 3) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          low = Math.min(low, point.y);
          high = Math.max(high, point.y);
          point.project(camera);
          const px = (point.x * 0.5 + 0.5) * window.innerWidth;
          const py = (-point.y * 0.5 + 0.5) * window.innerHeight;
          out.left = Math.min(out.left, px);
          out.right = Math.max(out.right, px);
          out.top = Math.min(out.top, py);
          out.bottom = Math.max(out.bottom, py);
        }
      });
      if (!Number.isFinite(out.top)) return null;
      out.metres = Math.round((high - low) * 100) / 100;
      return out;
    };
    /*
     * How much of him something stands in front of, 0 to 3: a line from the
     * lens to his feet, his chest and his head, stopped by anything drawn
     * solid on the way. A wall already faded there, a piece cleared or
     * ghosted, a decal and his own body do not count. For counting, over a
     * walk, how often the picture has something between the lens and him.
     */
    const ray = new Raycaster();
    const from = new Vector3();
    const to = new Vector3();
    const eyeAt: [number, number, number] = [0, 0, 0];
    const focusAt: [number, number, number] = [0, 0, 0];
    const blocked = (): number => {
      scene.updateMatrixWorld();
      from.copy(camera.position);
      eyeAt[0] = from.x;
      eyeAt[1] = from.y;
      eyeAt[2] = from.z;
      focusAt[0] = playerBody.x;
      focusAt[1] = playerBody.y;
      focusAt[2] = playerBody.z;
      let count = 0;
      for (const height of [0.15, 0.7, 1.15]) {
        to.set(playerBody.x, playerBody.y + height, playerBody.z);
        const span = from.distanceTo(to);
        ray.set(from, to.sub(from).normalize());
        ray.far = span - 0.35;
        const hit = ray.intersectObjects(scene.children, true).find((found) => {
          const mesh = found.object as Mesh;
          if (!(mesh as { isMesh?: boolean }).isMesh) return false;
          if ((mesh as { isSkinnedMesh?: boolean }).isSkinnedMesh) return false;
          for (let up: Object3D | null = mesh; up !== null; up = up.parent)
            if (!up.visible) return false;
          const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          if (material === undefined || !material.visible) return false;
          if (material.transparent || material.opacity < 0.9 || !material.depthWrite) return false;
          /* One piece of a merged mesh, cleared: its slot is in the vertices. */
          const slot =
            found.face === null || found.face === undefined
              ? undefined
              : (mesh.geometry.attributes[PIECE_ATTRIBUTE]?.getX(found.face.a) ?? 0);
          if (slot !== undefined && pieceSolid(slot) < 0.5) return false;
          const fades = material.customProgramCacheKey().includes('wall-fade');
          if (
            fades &&
            wallFadeAt(
              [found.point.x, found.point.y, found.point.z],
              eyeAt,
              focusAt,
              wallFadeUniforms.uFadeStrength.value,
            ) > 0.5
          )
            return false;
          return true;
        });
        if (hit !== undefined) count += 1;
      }
      return count;
    };
    const host = window as unknown as {
      __roomateBlocked?: typeof blocked;
      __roomateSkins?: typeof skins;
      __roomateDrawnBox?: typeof drawn;
      __roomateShare?: (share: number | null) => void;
    };
    host.__roomateShare = (share) => {
      restAs = share;
    };
    host.__roomateSkins = skins;
    host.__roomateBlocked = blocked;
    host.__roomateDrawnBox = drawn;
    return () => {
      delete host.__roomateShare;
      if (host.__roomateSkins === skins) delete host.__roomateSkins;
      if (host.__roomateBlocked === blocked) delete host.__roomateBlocked;
      if (host.__roomateDrawnBox === drawn) delete host.__roomateDrawnBox;
    };
  }, [scene, camera]);
  const look = useRef(new Vector3(target[0], target[1], target[2]));
  const desired = useRef(new Vector3());
  /** The lens's own offset from its aim, this frame, for the facade check. */
  const held = useMemo(() => new Vector3(), []);
  const wantedPoint = useRef(new Vector3());
  /*
   * The scene's own far plane, as its canvas set it: the ladder may push the
   * far plane out, never pull it in past this. The street sets 900 m for its
   * skyline; pulled to 100 m it cut the city off a block past the corner
   * (measured 16 December at the founder's aerial angle).
   */
  const sceneFar = useRef('isPerspectiveCamera' in camera ? camera.far : 0);

  // The dev views frame themselves and must not drift: a fixed distance or
  // the plan view turns the ladder, the slack and the push-in off.
  const manual = distance !== undefined || plan;
  /*
   * Out of doors the game rests on the street camera (`CAMERA_STREET`):
   * low, behind the raccoon, a wider lens, him at about a fifth of the
   * screen with the street and the buildings above. BUILD-FLOW ruling 3.
   */
  const outdoors = !indoors && !manual;
  const zoomPlace = indoors ? 'indoors' : 'outdoors';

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
  /* Indoors the turn is held within the room's quarter; out of doors it goes all the way round. */
  const orbitRange = useCallback(
    () => (indoors ? CAMERA_ORBIT.indoorRange : Number.POSITIVE_INFINITY),
    [indoors],
  );
  const orbit = useOrbitDrag(gl.domElement, orbitRange, !manual);
  /* The camera's own read of the pad; the walk has its own (`useInput.ts`). */
  const pad = useMemo(() => new PadMachine(), []);
  useEffect(
    () =>
      onRest(() => {
        pad.reset();
      }),
    [pad],
  );
  /** The first look on arrival, and whether the player has been able to see it yet. */
  const arrival = useRef<ArrivalClock | null>(null);
  const arrivalSeen = useRef(false);
  /** Who is speaking, and how far the lens has turned and stepped back for them. */
  const speaker = useRef<SpeakerWatch>(newWatch());
  const speakerYaw = useRef<Turning>({ at: 0, speed: 0 });
  const speakerArm = useRef<Turning>({ at: 1, speed: 0 });
  /** And how far the aim has moved towards them, in metres. */
  const speakerAim = useRef({ x: { at: 0, speed: 0 }, z: { at: 0, speed: 0 } });
  /** The arm with nobody speaking, and the longest the ceiling allows, along the floor. */
  const speakerReach = useRef({ arm: 1, longest: 1 });
  /** The body's write count last frame, and the point watched this frame (reused). */
  const bodyStamp = useRef(playerBody.stamp);
  const watched = useMemo<[number, number, number]>(
    () => [target[0], target[1], target[2]],
    [target],
  );
  /** How long he has been walking, in milliseconds, so a turn eases back behind him. */
  const walkingMs = useRef(0);
  const lastFocus = useRef<readonly [number, number] | null>(null);
  /** The indoor arm, eased: in fast before a wall, out slow. */
  const easedArm = useRef<number | null>(null);
  /*
   * Where the camera actually is on the ladder, easing towards the player's.
   *
   * `ZOOM_LEVEL` says which stop a named zoom means; `restingRung` holds
   * that to the one rule a framing nobody chose has to keep, which is that
   * the raccoon is still the subject of it. The street names the building
   * stop and is brought down a rung by it; the flat names the room stop and
   * is already there.
   */
  const easedPosition = useRef(restFor(ZOOM_LEVEL[zoom], outdoors));
  /** The `zoom` prop as it was last seen, so a change commands a move. */
  const lastZoom = useRef<CameraZoom | null>(null);
  /** The distance in use while a caller overrides it. */
  const easedDistance = useRef<number | null>(null);
  /** The push-in while a chore runs, eased in and out. */
  const easedPush = useRef(1);
  /** The last world-mark opacity written to the document. */
  const marks = useRef(1);
  /** How far in a small room has brought the camera, eased; null before the first frame. */
  const fit = useRef<number | null>(null);
  /** How much of the offset was clear last frame, eased so corners glide. */
  const easedClear = useRef(1);

  /** The bearing the camera is actually at, easing towards the one it wants. */
  const easedYaw = useRef<number>(CAMERA.yaw);
  /** The chosen view as it was last seen, so a change commands a stop. */
  const lastView = useRef<CameraViewId | null>(null);
  /** Out of doors: which way the view looks and why, the turn on its way there, and how much of the picture is a square's. */
  const street = useRef<StreetHeading | null>(null);
  const streetTurn = useRef<Turning>({ at: CAMERA.yaw, speed: 0 });
  const squareShare = useRef<Turning>({ at: 0, speed: 0 });
  /** How far the aim leads him across the picture, in metres. */
  const lead = useRef<Turning>({ at: 0, speed: 0 });
  /** Frames left in which the camera is put where it belongs and does not ease there: he was just put down. */
  const placedFor = useRef(0);
  /** Whether he has been seen since he was put down here. */
  const shownHere = useRef(false);
  const openTo = blockers ?? NO_BLOCKERS;
  const riding = useDriving((s) => s.riding !== null);
  /** The director's request count last frame, so a new cut is seen once. */
  const directorSerial = useRef(useCameraDirector.getState().serial);

  /** A ride's own lens, while one has it (`camera/rideLens.ts`). */
  const ride = useMemo(() => new RideStage(), []);

  const reducedMotion = useProfile((s) => s.settings.reducedMotion);
  /*
   * The player's camera view, from Settings. Changing it re-renders this
   * component once and the next frame is already shot the new way: no
   * reload, no cut, which is what the founder asked for on 2026-12-08.
   */
  const viewId = useProfile((s) => s.settings.cameraView);
  /* Which thumb steers: the action keys stand on the other side. */
  const stickSide = useProfile((s) => s.settings.stickSide);
  const view = CAMERA_VIEWS[viewId];
  // One re-render when a chore starts and one when it ends, not one a tick.
  const interacting = useGameStore((s) => s.action !== null);
  /* The piece he is using or walking to is not cleared from under him. */
  const usingId = useGameStore((s) => s.action?.objectId ?? s.approach?.objectId ?? null);
  useEffect(
    () => () => {
      keepForeground(null);
    },
    [],
  );

  const clock = useThree((state) => state.clock);
  useEffect(() => holdable(clock), [clock]);

  useFrame((_, sceneDelta) => {
    const delta = cameraStep(sceneDelta);
    if ('isPerspectiveCamera' in camera) ride.begin(camera);
    const aspect = size.width / size.height;
    const given = targetRef?.current ?? target;
    /*
     * Watch the body, not the mover: an action settles him onto a seat or a
     * bed a step from where he stood, and the lens goes with him. Only while
     * his body is being written this frame, and only near the target the
     * scene gave, so a scene with no player, or one framing something else,
     * keeps its own aim. The aim itself is eased below, so sitting down and
     * standing up are a glide.
     */
    const bodyLive = !manual && playerBody.stamp !== bodyStamp.current;
    bodyStamp.current = playerBody.stamp;
    if (
      bodyLive &&
      Math.hypot(playerBody.x - given[0], playerBody.z - given[2]) < CAMERA_FEEL.bodyFollowWithin
    ) {
      watched[0] = playerBody.x;
      watched[1] = given[1];
      watched[2] = playerBody.z;
    } else {
      watched[0] = given[0];
      watched[1] = given[1];
      watched[2] = given[2];
    }
    const t = watched;

    // A caller naming close or wide is commanding a stop: the player's own
    // position follows it, and they can pinch away from it afterwards.
    if (lastZoom.current !== zoom) {
      /* On arrival his own zoom wins over the place's default (`zoomMemory.ts`). */
      /* Only where the scene asks for the play framing: a scene that opens wide on purpose keeps its own. */
      const own =
        lastZoom.current === null && !manual && zoom === 'close' ? rememberedZoom(zoomPlace) : null;
      lastZoom.current = zoom;
      gesture.current.position = own ?? restFor(ZOOM_LEVEL[zoom], outdoors);
      gesture.current.movedAt = 0;
      if (own !== null) easedPosition.current = clampPosition(own, ceiling.current);
    }

    // Picking a view in Settings is the same kind of command: it moves the
    // player's own position to the stop that view rests at, and they can
    // pinch away from it immediately afterwards.
    if (lastView.current !== viewId) {
      const first = lastView.current === null;
      lastView.current = viewId;
      if (!first) {
        gesture.current.position = restFor(view.restLevel, outdoors, true);
        gesture.current.movedAt = 0;
      }
    }

    /* A gamepad's right stick and triggers: the same turn and zoom a finger makes. */
    if (!manual) {
      const read = inputSuspended() ? null : pad.read(connectedPads());
      if (read === null) pad.reset();
      else
        padCamera(
          read,
          delta,
          orbit.current,
          gesture.current,
          orbitRange(),
          ceiling.current,
          performance.now(),
        );
    }

    let framed: number;
    let pitch: number;
    /** How much of this frame is the low indoor camera (0 outdoors and on the map). */
    let lowShare = 0;
    let fov: number = CAMERA.fov;
    let aimLift = 0;
    let sideShift = 0;
    if (manual) {
      const wanted = distance ?? distanceForAspect(aspect, CAMERA_ZOOM[zoom]);
      if (easedDistance.current === null) easedDistance.current = wanted;
      const ease = 1 - Math.exp((-delta * 1000) / CAMERA.zoomEaseMs);
      easedDistance.current += (wanted - easedDistance.current) * ease;
      framed = easedDistance.current;
      pitch = plan ? 89 : (heldPitch ?? pitchForAspect(aspect));
    } else {
      // Where the climb has to stop so the raccoon is never lost. Worked out
      // before the gesture is read, so a pinch already past it is brought
      // back rather than held out there for a frame.
      ceiling.current = Math.min(
        topReachableIndex(),
        readableCeiling(aspect, size.height, outdoors),
      );
      // A moment after the player stops moving the camera rests: exactly
      // where he left it up to the room stop, and on a whole stop above it
      // (`restAt`). It no longer eases to a stop he did not choose.
      const held = gesture.current;
      const resting =
        !held.gesturing && performance.now() - held.movedAt > CAMERA_FEEL.settleAfterMs;
      const wantedPosition = resting
        ? restAt(
            held.position,
            ceiling.current,
            outdoors ? ladderIndexOf('room') : CAMERA_INDOOR.wideEnd,
          )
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
        /* What he chose and has come to rest at is his: kept for the next room and the next visit. */
        if (held.movedAt > 0) rememberZoom(zoomPlace, wantedPosition);
      }

      const high = { ...framingAt(easedPosition.current, aspect), fov: CAMERA.fov, aimLift: 0 };
      lowShare = outdoors ? 0 : lowCameraShare(easedPosition.current);
      const low = indoorLens(aspect, restAs ?? undefined, home);
      const framing = outdoors
        ? streetFramingAt(easedPosition.current, aspect, squareShare.current.at)
        : lowShare <= 0
          ? high
          : {
              ...high,
              pitch: high.pitch + (low.pitch - high.pitch) * lowShare,
              fov: high.fov + (low.fov - high.fov) * lowShare,
              aimLift: (low.aimHeight - t[1]) * lowShare,
            };
      fov = framing.fov;
      aimLift = framing.aimLift;
      sideShift = 'sideShift' in framing ? framing.sideShift : low.sideShift * lowShare;
      setCameraLevel(framing.level);
      marks.current = publishWorldMarks(worldMarkOpacity(easedPosition.current), marks.current);

      const pushWanted = interacting && !reducedMotion ? CAMERA_FEEL.interactionPush : 1;
      const pushEase = 1 - Math.exp((-delta * 1000) / CAMERA_FEEL.interactionPushMs);
      easedPush.current += (pushWanted - easedPush.current) * pushEase;

      // The chosen view is an adjustment on top of the ladder, not a second
      // camera: the stop still decides the framing and the clamps still have
      // the last word, so no view can put the lens inside a wall or lose the
      // raccoon off the end of the screen.
      pitch = Math.min(Math.max(framing.pitch + view.pitchOffset, 4), 88);
      /*
       * Indoors, a room smaller than the frame brings the camera in until it
       * fills it: a bedroom shot is the bedroom, not the building's outside
       * round it. Eased, so walking from the living room into a bedroom is a
       * glide, and clamped again below so it never ends up inside a wall.
       */
      const here =
        rooms !== undefined && indoors && lowShare < 1
          ? roomBoundsAt(rooms, t[0], t[2])
          : undefined;
      const fitWanted =
        here === undefined
          ? 1
          : roomFitScale(here, {
              distance: framing.distance * view.distanceScale,
              pitchDegrees: pitch,
              yawDegrees: easedYaw.current,
              fovDegrees: fov,
              aspect,
            });
      if (fit.current === null || reducedMotion) fit.current = fitWanted;
      else
        fit.current +=
          (fitWanted - fit.current) * (1 - Math.exp((-delta * 1000) / ROOM_FRAME.fitEaseMs));
      const fitted = framing.distance * easedPush.current * view.distanceScale * fit.current;
      framed = clampDistance(fitted, pitch, t[1], size.height, outdoors ? { fov } : null);
      /*
       * The low indoor camera: an arm from his chest, as long as the stop
       * asks, held under the ceiling and inside the flat. Blended into the
       * high view on the way up to the map.
       */
      if (lowShare > 0) {
        const restArm =
          armAt(easedPosition.current, ladderIndexOf('room'), low) * easedPush.current;
        const wantedArm = restArm * speakerArm.current.at;
        /* Held under the ceiling and by nothing else: the lens may stand outside (`indoorArm.ts`). */
        /* Under this room's own ceiling: a taller room lets the arm run, a lower one holds it. */
        const ceiling = ceilingAt(rooms, t[0], t[2], ceilingY);
        const arm = indoorArm(wantedArm, ceiling, pitch, low.aimHeight);
        const along = Math.cos((pitch * Math.PI) / 180);
        speakerReach.current.arm = indoorArm(restArm, ceiling, pitch, low.aimHeight) * along;
        speakerReach.current.longest =
          indoorArm(Number.POSITIVE_INFINITY, ceiling, pitch, low.aimHeight) * along;
        if (easedArm.current === null || reducedMotion) easedArm.current = arm;
        perfStats.cameraArm = arm;
        perfStats.cameraArmWanted = wantedArm;
        const armMs = arm < easedArm.current ? CAMERA_INDOOR.armInMs : CAMERA_INDOOR.armOutMs;
        easedArm.current += (arm - easedArm.current) * (1 - Math.exp((-delta * 1000) / armMs));
        framed = framed + (easedArm.current - framed) * lowShare;
      } else {
        easedArm.current = null;
      }
      /*
       * Indoors the high lens has to stay high enough to clear the walls, so
       * in a small room it often cannot come in as far as the fit asks. What
       * the distance could not give, the lens gives instead: it narrows by
       * the same share, and the room fills the frame from where the camera is.
       */
      if (!outdoors && lowShare <= 0 && framed > fitted) {
        fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (fitted / framed)) * 180) / Math.PI;
      }
    }

    /*
     * A shot another lane asked for (`cameraDirector.ts`). It replaces only
     * what it names, and its distance goes through the same clamp as the
     * rig's own, so a story shot cannot put the lens inside a wall.
     */
    const director = useCameraDirector.getState();
    const shot = manual ? null : director.shot;
    const cutNow = shot !== null && shot.cut && director.serial !== directorSerial.current;
    directorSerial.current = director.serial;
    if (shot !== null) {
      pitch = shot.pitch ?? pitch;
      fov = shot.fov ?? fov;
      if (shot.distance !== undefined) {
        framed = clampDistance(
          shot.distance,
          pitch,
          shot.at?.y ?? t[1],
          size.height,
          outdoors ? { fov } : null,
        );
      }
    }

    // Frame-rate independent easing: the same smoothing time whether the
    // phone is managing 30 fps or 60.
    const ease = 1 - Math.exp((-delta * 1000) / CAMERA.smoothingMs);
    if (shot?.at === undefined) {
      /*
       * He stands a little toward the stick's side, so the action keys'
       * column is clear of him: the aim is to his side, toward them. Out of
       * doors it also leads him when he walks across the picture.
       */
      if (outdoors) {
        const right = ((easedYaw.current + 90) * Math.PI) / 180;
        const across =
          street.current === null
            ? 0
            : street.current.goingX * Math.sin(right) + street.current.goingZ * Math.cos(right);
        easeTo(lead.current, across * CAMERA_STREET.lead, CAMERA_STREET.settleMs, delta);
      }
      const bearing = (easedYaw.current * Math.PI) / 180;
      const aside = sideShift * (stickSide === 'right' ? -1 : 1) + lead.current.at;
      wantedPoint.current.set(
        t[0] + Math.cos(bearing) * aside + speakerAim.current.x.at,
        t[1] + aimLift,
        t[2] - Math.sin(bearing) * aside + speakerAim.current.z.at,
      );
    } else wantedPoint.current.set(shot.at.x, shot.at.y, shot.at.z);
    const room =
      rooms !== undefined && indoors && !manual && shot?.at === undefined && lowShare < 1
        ? roomBoundsAt(rooms, t[0], t[2])
        : undefined;
    if (room !== undefined) {
      const kept = keepRoomInFrame(wantedPoint.current, room, {
        distance: framed,
        pitchDegrees: pitch,
        yawDegrees: easedYaw.current,
        fovDegrees: fov,
        aspect,
      });
      wantedPoint.current.x = kept.x;
      wantedPoint.current.z = kept.z;
    }
    fov += ride.widened(delta);
    // The far plane follows the ladder, so climbing above the building does
    // not clip the world off. It never moves while the camera is in the flat.
    const far = Math.max(sceneFar.current, farPlaneFor(framed));
    if ('isPerspectiveCamera' in camera && (camera.far !== far || camera.fov !== fov)) {
      camera.far = far;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    /*
     * The bearing. A fixed view keeps the house angle the apartment
     * references are shot at; a view that follows the shoulder swings round
     * to sit behind the raccoon — his facing plus half a turn — and eases
     * there on its own clock, so turning on the spot does not whip the room
     * around. It works in degrees, like the rest of this file's camera
     * maths, and takes the short way round rather than unwinding.
     *
     * Indoors it never follows: the flat's walls are cut for one bearing,
     * so a camera that swung behind the raccoon would be outside the
     * building looking at the back of one.
     */
    let yawEaseMs: number = view.yawEaseMs;
    let wantedYaw: number = CAMERA.yaw;
    if (outdoors) {
      /*
       * Along the street, toward where he is going (`camera/streetHeading.ts`).
       * The lens stands behind, so its bearing is the way it looks turned
       * half round. While the camera is in the player's hands nothing turns.
       */
      const steering =
        !ride.held &&
        (orbit.current.held === true ||
          performance.now() - orbit.current.movedAt < CAMERA_ORBIT.heldForMs);
      const facing = (playerFacing.radians * 180) / Math.PI;
      let way = street.current;
      if (way === null || (!riding && putDown(way, t[0], t[2]))) {
        /*
         * Put down here (the first time, out of a shop, off the map): the
         * view starts behind him, with nothing carried over from the last
         * place, and eases from there to run along the street.
         */
        way = arriveHeading(ways, openTo, t[0], t[2], facing);
        street.current = way;
        streetTurn.current = { at: bearingBehind(playerFacing.radians), speed: 0 };
        squareShare.current = { at: way.kind === 'square' ? 1 : 0, speed: 0 };
        orbit.current.yaw = 0;
        orbit.current.tilt = 0;
        placedFor.current = 2;
        shownHere.current = false;
      } else if (riding) followRide(way, t[0], t[2], facing);
      else stepHeading(way, ways, openTo, t[0], t[2], steering);
      /* Behind a loading card or a curtain nothing turns: the ease is for him to see. */
      shownHere.current ||= inView();
      /* The one place the bearing out of doors is decided, on foot and at the wheel. */
      const settle = reducedMotion ? 1 : CAMERA_STREET.settleMs;
      if (shownHere.current) turnTowards(streetTurn.current, way.heading + 180, settle, delta);
      easeTo(squareShare.current, way.kind === 'square' ? 1 : 0, settle, delta);
      wantedYaw = streetTurn.current.at;
      /* The turn has its own ease, and the player's drag on top of it has none. */
      yawEaseMs = 0;
    }
    /*
     * The player's own turn, on top of whatever bearing the rig wants. It
     * stays while he stands; once he has been walking a while it eases back,
     * so the chase camera ends up behind him again. Indoors it stays put:
     * a room is looked round, not run through.
     */
    if (!manual) {
      const here: readonly [number, number] = [t[0], t[2]];
      const last = lastFocus.current;
      const stepped = last === null ? 0 : Math.hypot(here[0] - last[0], here[1] - last[1]);
      lastFocus.current = here;
      walkingMs.current = stepped > 0.002 ? walkingMs.current + delta * 1000 : 0;
      if (
        outdoors &&
        !ride.held &&
        orbit.current.held !== true &&
        performance.now() - orbit.current.movedAt >= CAMERA_ORBIT.heldForMs
      ) {
        const keep = orbitReturn(walkingMs.current, delta);
        orbit.current.yaw *= keep;
        orbit.current.tilt *= keep;
      }
      /* A ride that has the lens has his drag too: then this is only what was left of it. */
      const turned = ride.turn(orbit.current, delta);
      wantedYaw += turned.yaw;
      /*
       * The first look (`camera/arrival.ts`): his face on coming
       * home, the place on coming in anywhere else, held, then eased away; at once if he walks. Taken once,
       * from the way he faces on the first frame his body is live, and not
       * at all for someone who has asked for less motion. Indoors only: out
       * of doors the first thing to see is the street, and put down facing a
       * front door the lens in front of him was inside the house.
       */
      if (bodyLive && takesFirstLook(indoors, openAir, home, reducedMotion) && !ARRIVE_OFF) {
        const first: ArrivalClock = arrival.current ?? {
          turn: firstTurn(
            home,
            (playerFacing.radians * 180) / Math.PI,
            wantedYaw,
            indoors ? CAMERA_ORBIT.indoorRange : Number.POSITIVE_INFINITY,
            floor === undefined
              ? undefined
              : {
                  x: t[0],
                  z: t[2],
                  ...floor,
                  solids,
                  lens: {
                    flat: framed * Math.cos((pitch * Math.PI) / 180),
                    y: look.current.y + framed * Math.sin((pitch * Math.PI) / 180),
                  },
                },
          ),
          holdMs: firstHold(home),
          sinceMs: 0,
          leftAtMs: null,
        };
        arrival.current = first;
        /* The hold starts when the loading card and the curtain are off and he is drawn, not at mount. */
        arrivalSeen.current ||= inView();
        /*
         * Walking by the mover's own speed: the aim passing from the place he
         * was put to his body reads as a step, and it spent the hold on the
         * first frame of every visit.
         */
        const left = stepArrival(
          first,
          delta * 1000,
          arrivalSeen.current,
          playerBody.speed > CAMERA_ARRIVAL.walkingSpeed,
          reducedMotion ? ARRIVAL_CUT : CAMERA_ARRIVAL,
        );
        wantedYaw += first.turn * left;
        perfStats.arrivalLook = left;
      }
      if (indoors && lowShare > 0) {
        const wanted = watchSpeaker(
          speaker.current,
          {
            yaw: wantedYaw,
            from: CAMERA.yaw - CAMERA_ORBIT.indoorRange,
            to: CAMERA.yaw + CAMERA_ORBIT.indoorRange,
            ...speakerReach.current,
            halfView: (Math.atan(Math.tan((fov * Math.PI) / 360) * aspect) * 180) / Math.PI,
          },
          { x: t[0], z: t[2] },
          delta * 1000,
          sinceHisTurn(orbit.current),
        );
        const settle = reducedMotion ? 1 : CAMERA_SPEAKER.settleMs;
        if (speaker.current.his && speakerYaw.current.at !== 0) {
          /* He takes the lens from where it is: what it had turned for the talk is his turn now. */
          const had = speakerYaw.current.at;
          const range = CAMERA_ORBIT.indoorRange;
          orbit.current.yaw = Math.min(range, Math.max(-range, orbit.current.yaw + had));
          speakerYaw.current = { at: 0, speed: 0 };
          wantedYaw += had;
        } else easeTo(speakerYaw.current, wanted.turn, settle, delta);
        easeTo(speakerArm.current, wanted.arm, settle, delta);
        easeTo(speakerAim.current.x, (speaking.x - t[0]) * wanted.aim, settle, delta);
        easeTo(speakerAim.current.z, (speaking.z - t[2]) * wanted.aim, settle, delta);
        wantedYaw += speakerYaw.current.at;
      }
      pitch = Math.min(Math.max(pitch + turned.tilt, 4), 88);
    }
    if (shot !== null && shot.yaw !== null) wantedYaw = shot.yaw;
    if (yawEaseMs <= 0 || reducedMotion || cutNow) {
      easedYaw.current = wantedYaw;
    } else {
      const turn = ((wantedYaw - easedYaw.current + 540) % 360) - 180;
      easedYaw.current += turn * (1 - Math.exp((-delta * 1000) / yawEaseMs));
    }

    /*
     * A soft deadzone: small steps do not shove the room about, a real walk
     * takes the camera with it. Along the line to the lens it is nearly
     * none under the low camera, because slack there is his size on the
     * screen (`CAMERA_FEEL.deadzoneDepth`). The dev tools aim at a fixed
     * point, so they skip the slack and go straight there.
     */
    /* Just put down: the aim is there at once, not trailing in from the last place. */
    const placed = placedFor.current > 0;
    if (placed) placedFor.current -= 1;
    if (cutNow || placed) look.current.copy(wantedPoint.current);
    else if (manual) look.current.lerp(wantedPoint.current, ease);
    else {
      const across = (outdoors ? CAMERA_STREET.slack : CAMERA_FEEL.deadzone) * view.slackScale;
      const toLens = (easedYaw.current * Math.PI) / 180;
      followTo(
        look.current,
        wantedPoint.current,
        Math.sin(toLens),
        Math.cos(toLens),
        across,
        across + (Math.min(across, CAMERA_FEEL.deadzoneDepth) - across) * (outdoors ? 1 : lowShare),
        ease,
      );
    }
    const offset = cameraOffset(framed, pitch, easedYaw.current);
    /*
     * The way back, with the buildings in it. A wanted offset that runs
     * through a facade is shortened to the last point the raccoon is still
     * visible from, and the shortening itself is eased — a camera that
     * snapped in at a corner would read as a cut. At a shop front it swings
     * out first, clear of the signs.
     */
    if (blockers !== undefined && blockers.length > 0) {
      if (outdoors) offset.copy(outFromWall(blockers, look.current, offset));
      const wantedClear = clearCameraFraction(
        blockers,
        { x: look.current.x, y: look.current.y, z: look.current.z },
        { x: offset.x, y: offset.y, z: offset.z },
      );
      /* In fast, out slow: being inside a wall for half a second is worse
         than taking half a second to come back out of one. */
      const clearMs =
        wantedClear < easedClear.current ? CAMERA_FEEL.wallPullInMs : CAMERA_FEEL.wallEaseOutMs;
      const clearEase = 1 - Math.exp((-delta * 1000) / clearMs);
      easedClear.current += (wantedClear - easedClear.current) * clearEase;
      offset.multiplyScalar(easedClear.current);
    }
    desired.current.copy(look.current).add(offset);
    if (cutNow || placed) camera.position.copy(desired.current);
    else camera.position.lerp(desired.current, ease);
    /*
     * CITY-134: the pull-in above is eased, and so is the position, so at a
     * corner the lens trailed into the facade for about a quarter second.
     * Wherever the two easings leave it, the lens itself is never inside a
     * building: where it is, it is pulled back along its own line to the
     * last clear point, this frame.
     */
    if (blockers !== undefined && blockers.length > 0) {
      held.subVectors(camera.position, look.current);
      const clearNow = clearCameraFraction(
        blockers,
        { x: look.current.x, y: look.current.y, z: look.current.z },
        { x: held.x, y: held.y, z: held.z },
      );
      if (clearNow < 1) camera.position.copy(look.current).addScaledVector(held, clearNow);
    }
    if (hall && floor !== undefined && !manual && shot === null && lowShare > 0) {
      /* The last word, after every easing: wherever they leave it, it is inside. */
      const inside = insideHall(camera.position, look.current, floor);
      held.copy(inside.look).sub(look.current).multiplyScalar(lowShare).add(look.current);
      camera.position.lerp(desired.current.copy(inside.lens), lowShare);
      camera.lookAt(held);
    } else camera.lookAt(look.current);
    if (!manual && 'isPerspectiveCamera' in camera) {
      ride.finish(
        camera,
        look.current,
        orbit.current,
        aspect,
        delta,
        performance.now(),
        delta > 0 &&
          inView() &&
          !holdsSim(usePause.getState().paused, useNetStore.getState().status),
      );
    }

    /* The near-wall fade follows the low camera in and out (`camera/wallFade.ts`). */
    const fadeWanted = indoors && !manual ? lowShare : 0;
    const fadeEase = 1 - Math.exp((-delta * 1000) / CAMERA_INDOOR.fadeEaseMs);
    wallFadeUniforms.uFadeStrength.value +=
      (fadeWanted - wallFadeUniforms.uFadeStrength.value) * fadeEase;
    lensStands.x = camera.position.x;
    lensStands.y = camera.position.y;
    lensStands.z = camera.position.z;
    lensStands.live = indoors;
    wallFadeUniforms.uFadeEye.value.copy(camera.position);
    wallFadeUniforms.uFadeFocus.value.set(t[0], t[1], t[2]);
    /* Furniture in the way, and what hangs on a faded wall, in the same pass. */
    keepForeground(usingId);
    /* `?debug=1&camfade=0`: furniture is left alone, to measure what clearing it costs a frame. */
    fadeEye[0] = camera.position.x;
    fadeEye[1] = camera.position.y;
    fadeEye[2] = camera.position.z;
    fadeFocus[0] = t[0];
    fadeFocus[1] = t[1];
    fadeFocus[2] = t[2];
    if (!FADE_OFF)
      stepForegroundFade(
        fadeEye,
        fadeFocus,
        wallFadeUniforms.uFadeStrength.value,
        delta,
        Math.tan((fov * Math.PI) / 360) * aspect,
      );

    // What the world lane reads to decide what to stream, and what the debug
    // read-out and the camera spec check.
    cameraView.position = manual ? 0 : easedPosition.current;
    cameraView.distance = framed;
    cameraView.x = look.current.x;
    cameraView.z = look.current.z;
    cameraView.yaw = easedYaw.current;
    perfStats.cameraYaw = easedYaw.current;
    perfStats.cameraDistance = framed;
    perfStats.cameraLevel = cameraView.level;
    /* The proof that a room shot is the room: how much of the frame it fills. */
    if (debugEnabled()) {
      perfStats.worldStage = useWorldLoad.getState().stage;
      perfStats.cameraPitch = pitch;
      perfStats.cameraFov = fov;
      camera.updateMatrixWorld();
      measureBox(camera, t[0], t[2], size.width, size.height, perfStats.playerBox);
      perfStats.roomShare =
        room === undefined
          ? -1
          : roomShare(camera, room, 0, ceilingAt(rooms, t[0], t[2], ceilingY));
    }
  });

  // The locator rides with the rig rather than with the scene: it is the
  // camera's own answer to its own distance, and mounting it here means the
  // flat and the street both get it without either lane's file changing.
  return <PlayerLocator />;
}
