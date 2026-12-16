/**
 * One shot of pitch film 2 (`PITCH2_SHOTS`), played in whichever world the
 * page opened: the camera on its keys, the roommates on their beats, and
 * the film's own props. Loaded only by `FilmSlot`, in development builds.
 *
 * The shot's clock is the only clock: it holds on its first frame until the
 * recorder calls `window.roomateFilmStart()` once the world has loaded
 * (`&filmhold=1`), or stands at one moment for a still (`&filmat=<s>`), so a
 * frame-stepped recording draws exactly the same picture every time.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CatmullRomCurve3,
  PerspectiveCamera,
  Points,
  Raycaster,
  Sprite,
  Vector3,
  type Camera,
  type Object3D,
} from 'three';
import { pitch2Shot, type Pitch2Shot, type Pitch2Stage } from '@roomate/content';
import { layBeats } from '@roomate/sim';
import { blockScene, type StagePose } from '../comedy/gate/blocking.ts';
import { StagedCast, type StagedActor } from '../comedy/gate/StagedCast.tsx';
import { useHudHidden } from '../hud/hudHidden.ts';
import { levelAt, voiceTakeLips, type VoiceEnvelope } from '../scene/face/lipFlap.ts';
import { LOOK_HEIGHT_M } from '../scene/motion.ts';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import { splineAt } from '../world/winter/FilmCamera.tsx';
import { FilmProps, type ActorSpots } from './FilmProps.tsx';
import { LiftCues } from './LiftCues.tsx';
import { closeUpsOf, shotLines, type CloseUp, type ShotLine } from './lines.ts';
import { SHOT_CLOCK } from './shotClock.ts';

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/** A face close-up's lens: metres from the eyes, the angle off the nose, the lens's field. */
const CLOSE = { fromM: 1.75, toM: 1.45, angleDeg: 24, fov: 32, dropM: 0.06 } as const;
/** Angles tried, in turn, for a lens with nothing between it and the face. */
const CLOSE_TRIES = [1, 1.7, 0.4, -1, -1.7] as const;

/** Where a close-up's lens stands round a face, for one try. */
function closeLens(
  spot: { readonly x: number; readonly y: number; readonly z: number; readonly facing: number },
  side: number,
  distance: number,
  out: Vector3,
): Vector3 {
  const angle = spot.facing + ((CLOSE.angleDeg * Math.PI) / 180) * side;
  return out.set(
    spot.x + Math.sin(angle) * distance,
    spot.y + LOOK_HEIGHT_M - CLOSE.dropM,
    spot.z + Math.cos(angle) * distance,
  );
}

/**
 * The side of the face with a clear line to the lens: a ray from the eyes
 * to each try, the first with nothing in the way (a wall, a door, another
 * raccoon) closer than the lens.
 */
function clearSide(
  scene: Object3D,
  camera: Camera,
  spot: { readonly x: number; readonly y: number; readonly z: number; readonly facing: number },
  side: number,
): number {
  const eyes = new Vector3(spot.x, spot.y + LOOK_HEIGHT_M, spot.z);
  const lens = new Vector3();
  const ray = new Raycaster();
  for (const k of CLOSE_TRIES) {
    const s = side * k;
    closeLens(spot, s, CLOSE.fromM + 0.15, lens);
    const dir = lens.clone().sub(eyes);
    const far = dir.length();
    ray.set(eyes, dir.normalize());
    ray.near = 0.3;
    ray.far = far;
    /* Sprites and billboards need the lens to be hit at all. */
    ray.camera = camera;
    let hits: ReturnType<Raycaster['intersectObject']>;
    try {
      hits = ray.intersectObject(scene, true);
    } catch {
      /* Something on the stage that cannot be ray-tested: take this side unproven. */
      return s;
    }
    const hit = hits.find(
      (h) => h.object.visible && !(h.object instanceof Sprite) && !(h.object instanceof Points),
    );
    if (hit === undefined) return s;
  }
  return side;
}

function ShotCamera({
  shot,
  spots,
}: {
  readonly shot: Pitch2Shot;
  readonly spots: ActorSpots;
}): null {
  const keys = shot.camera;
  const scene = useThree((s) => s.scene);
  const ups = useMemo(() => closeUpsOf(shot), [shot]);
  const chosen = useRef(new Map<CloseUp, number>());
  const wideFov = useRef<number | null>(null);
  const path = useMemo(() => {
    if (keys === undefined || keys.length < 2) return null;
    return {
      film: { seconds: shot.seconds, storyFromS: 0, lensClearM: 0, keys },
      lens: new CatmullRomCurve3(
        keys.map((k) => new Vector3(...k.pos)),
        false,
        'centripetal',
      ),
      aim: new CatmullRomCurve3(
        keys.map((k) => new Vector3(...k.look)),
        false,
        'centripetal',
      ),
    };
  }, [keys, shot.seconds]);
  const target = useMemo(() => new Vector3(), []);
  /* The film's lens, not the player's: nobody near it fades into a ghost (`nearFade.ts`). */
  useEffect(() => registerDirectorCamera(), []);
  /* `&cam=x,y,z,lx,ly,lz` stands the lens still somewhere else: for scouting a frame. */
  const scout = useMemo(() => {
    const raw = query().get('cam')?.split(',').map(Number) ?? [];
    return raw.length === 6 && raw.every(Number.isFinite) ? raw : null;
  }, []);
  useFrame(({ camera }) => {
    if (camera instanceof PerspectiveCamera) wideFov.current ??= camera.fov;
    const fovTo = (fov: number): void => {
      if (!(camera instanceof PerspectiveCamera) || Math.abs(camera.fov - fov) < 1e-4) return;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    };
    if (scout !== null) {
      const [x = 0, y = 0, z = 0, lx = 0, ly = 0, lz = 0] = scout;
      camera.position.set(x, y, z);
      camera.lookAt(lx, ly, lz);
      return;
    }
    const s = SHOT_CLOCK.current / 1000;
    const up = ups.find((u) => s >= u.fromS && s < u.toS);
    const face = up === undefined ? undefined : spots.get(up.who);
    if (up !== undefined && face !== undefined) {
      let side = chosen.current.get(up);
      if (side === undefined) {
        side = clearSide(scene, camera, face, up.side);
        chosen.current.set(up, side);
      }
      /* A slow push in on the face across the line, eased at both ends. */
      const k = Math.min(1, Math.max(0, (s - up.fromS) / (up.toS - up.fromS)));
      const eased = k * k * (3 - 2 * k);
      closeLens(face, side, CLOSE.fromM + (CLOSE.toM - CLOSE.fromM) * eased, camera.position);
      camera.lookAt(face.x, face.y + LOOK_HEIGHT_M - CLOSE.dropM * 2, face.z);
      fovTo(CLOSE.fov);
      return;
    }
    fovTo(wideFov.current ?? 50);
    if (path === null) return;
    const u = splineAt(path.film, s);
    path.lens.getPoint(u, camera.position);
    path.aim.getPoint(u, target);
    camera.lookAt(target);
  });
  return null;
}

/** The clock: held, stepped by the frame, or stood at one moment. */
function ShotClock({ shot }: { readonly shot: Pitch2Shot }): null {
  const held = useMemo(() => {
    const raw = query().get('filmat');
    const at = raw === null ? NaN : Number(raw);
    return Number.isFinite(at) ? at * 1000 : null;
  }, []);
  const waiting = useRef(query().has('filmhold'));
  useEffect(() => {
    SHOT_CLOCK.current = 0;
    const start = (fromMs = 0): void => {
      SHOT_CLOCK.current = fromMs;
      waiting.current = false;
    };
    Object.assign(window, { roomateFilmStart: start });
    return () => {
      Reflect.deleteProperty(window, 'roomateFilmStart');
    };
  }, []);
  useFrame((_, delta) => {
    if (held !== null) {
      SHOT_CLOCK.current = held;
      return;
    }
    if (waiting.current) return;
    SHOT_CLOCK.current = Math.min(
      SHOT_CLOCK.current + Math.min(delta, 0.1) * 1000,
      shot.seconds * 1000,
    );
  });
  return null;
}

/** The mouth: the take's own loudness while its line plays, shut otherwise. */
function talked(
  lines: readonly ShotLine[],
  lips: ReadonlyMap<string, VoiceEnvelope> | null,
  actor: StagedActor,
): void {
  const s = SHOT_CLOCK.current / 1000;
  const line = lines.find((l) => l.who === actor.character && s >= l.fromS && s < l.toS);
  const envelope = line === undefined ? undefined : lips?.get(line.id);
  actor.motion.talk =
    line === undefined || envelope === undefined ? 0 : levelAt(envelope, s - line.fromS);
}

/** What the actors do beyond their beats, at the shot's time. */
function acted(shot: Pitch2Shot, actor: StagedActor): void {
  const s = SHOT_CLOCK.current / 1000;
  let lift = 0;
  let hidden = false;
  for (const a of shot.acting ?? []) {
    if (a.who !== actor.character || s < a.fromS || s >= a.toS) continue;
    if (a.clip !== undefined) {
      actor.motion.clip = a.clip;
      actor.motion.action = null;
    }
    if (a.lift !== undefined) lift = a.lift;
    if (a.at !== undefined) {
      actor.body.position.x = a.at.x;
      actor.body.position.z = a.at.z;
      actor.body.rotation.y = (a.at.facingDeg * Math.PI) / 180;
      actor.motion.speed = 0;
    }
    if (a.hidden === true) hidden = true;
  }
  actor.body.position.y = lift;
  actor.rig.visible = !hidden;
}

function ShotScene({
  shot,
  spots,
}: {
  readonly shot: Pitch2Shot;
  readonly spots: ActorSpots;
}): React.JSX.Element | null {
  const scene = shot.scene;
  const lines = useMemo(() => shotLines(shot), [shot]);
  const [lips, setLips] = useState<ReadonlyMap<string, VoiceEnvelope> | null>(null);
  useEffect(() => {
    voiceTakeLips().then(setLips, () => setLips(new Map()));
  }, []);
  const blocking = useMemo(() => {
    if (scene === undefined) return null;
    const laid = layBeats(scene.beats, { cast: scene.roles, level: 0 });
    return blockScene(laid.directions, scene, { objects: [], rooms: [] }, laid.endMs);
  }, [scene]);
  if (scene === undefined || blocking === null) return null;
  return (
    <StagedCast
      blocking={blocking}
      restMs={shot.seconds * 1000}
      time={() => SHOT_CLOCK.current - scene.fromS * 1000}
      onActor={(actor) => {
        acted(shot, actor);
        talked(lines, lips, actor);
        spots.set(actor.character, {
          x: actor.body.position.x,
          y: actor.body.position.y,
          z: actor.body.position.z,
          facing: actor.body.rotation.y,
        });
      }}
      onPose={(_pose: StagePose) => undefined}
    />
  );
}

export default function FilmTwo({
  shotId,
  stage,
}: {
  readonly shotId: string;
  readonly stage: Pitch2Stage;
}): React.JSX.Element | null {
  const shot = pitch2Shot(shotId);
  const spots = useMemo<ActorSpots>(() => new Map(), []);
  /* A film shot is the world alone: the game's buttons step aside. */
  useEffect(() => {
    useHudHidden.setState({ hidden: true });
    document.documentElement.dataset.hud = 'hidden';
  }, []);
  if (shot === undefined || shot.stage !== stage) return null;
  return (
    <>
      <ShotClock shot={shot} />
      <ShotScene shot={shot} spots={spots} />
      <FilmProps shot={shot} spots={spots} clock={SHOT_CLOCK} />
      <ShotCamera shot={shot} spots={spots} />
      {shot.lift === undefined ? null : <LiftCues presses={shot.lift} clock={SHOT_CLOCK} />}
    </>
  );
}
