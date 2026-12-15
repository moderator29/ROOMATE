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

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Vector3 } from 'three';
import { pitch2Shot, type Pitch2Shot, type Pitch2Stage } from '@roomate/content';
import { layBeats } from '@roomate/sim';
import { blockScene, type StagePose } from '../comedy/gate/blocking.ts';
import { StagedCast, type StagedActor } from '../comedy/gate/StagedCast.tsx';
import { splineAt } from '../world/winter/FilmCamera.tsx';
import { FilmProps, type ActorSpots } from './FilmProps.tsx';

/** The shot's clock, in milliseconds. */
export const SHOT_CLOCK = { current: 0 };

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

function ShotCamera({ shot }: { readonly shot: Pitch2Shot }): null {
  const keys = shot.camera;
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
  /* `&cam=x,y,z,lx,ly,lz` stands the lens still somewhere else: for scouting a frame. */
  const scout = useMemo(() => {
    const raw = query().get('cam')?.split(',').map(Number) ?? [];
    return raw.length === 6 && raw.every(Number.isFinite) ? raw : null;
  }, []);
  useFrame(({ camera }) => {
    if (scout !== null) {
      const [x = 0, y = 0, z = 0, lx = 0, ly = 0, lz = 0] = scout;
      camera.position.set(x, y, z);
      camera.lookAt(lx, ly, lz);
      return;
    }
    if (path === null) return;
    const u = splineAt(path.film, SHOT_CLOCK.current / 1000);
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
  if (shot === undefined || shot.stage !== stage) return null;
  return (
    <>
      <ShotClock shot={shot} />
      <ShotScene shot={shot} spots={spots} />
      <FilmProps shot={shot} spots={spots} clock={SHOT_CLOCK} />
      <ShotCamera shot={shot} />
    </>
  );
}
