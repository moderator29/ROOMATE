/**
 * Film 4's lens (`WORLD_SHOTS`): mounted on any page, it does nothing unless
 * the page was opened for one of the film's shots. Then it flies the shot's
 * move, eased in and out, on the page's own clock from the moment the
 * renderer says the world has loaded (`roomateWorldStart`), and it is a
 * director's camera, so nobody near it fades (`nearFade.ts`).
 *
 * Mount it after the page's own camera, so its frame is the last word.
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { worldShot, type WorldKey, type WorldShot } from '@roomate/content';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import { shotHanded, worldShotAsked } from './asked.ts';
import { stillAsked } from '../stills/stillAsked.ts';

/** The site's photographer (`tools/stills/`): its own chunk, and only a development build ever asks for it. */
const StillStage = lazy(() =>
  import('../stills/StillStage.tsx').then((m) => ({ default: m.StillStage })),
);

type Started = typeof globalThis & {
  roomateWorldStart?: (atSeconds?: number) => void;
  /** Another shot of the same place, without loading it again. */
  roomateWorldShot?: (shot: WorldShot) => void;
  /** Whether a loading card or curtain still covers the place, for the film tools. */
  roomateWorldCovered?: () => boolean;
};

/** Ease in and out: a drone that starts and stops without a jolt. */
function ease(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Where along the keys a moment falls, 0 to 1 by time, eased over the whole move. */
function along(keys: readonly WorldKey[], t: number): { u: number; fov: number } {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (first === undefined || last === undefined || last.t <= first.t)
    return { u: 0, fov: first?.fov ?? 50 };
  const s = first.t + (last.t - first.t) * ease((t - first.t) / (last.t - first.t));
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a !== undefined && b !== undefined && s <= b.t) {
      const k = (s - a.t) / Math.max(1e-6, b.t - a.t);
      return {
        u: (i + k) / (keys.length - 1),
        fov: (a.fov ?? 50) + ((b.fov ?? 50) - (a.fov ?? 50)) * k,
      };
    }
  }
  return { u: 1, fov: last.fov ?? 50 };
}

function Lens({ shot }: { readonly shot: WorldShot }): null {
  /* Real play left to its own camera keeps the game's fades: only a placed lens turns them off. */
  const placed = shot.move.kind !== 'hold' || worldShotAsked() !== null;
  useEffect(() => (placed ? registerDirectorCamera() : undefined), [placed]);
  const startedAt = useRef<number | null>(null);
  const from = useRef<{ pos: Vector3; dir: Vector3; fov: number } | null>(null);
  useEffect(() => {
    const page = globalThis as Started;
    /* `atSeconds` starts the move part-way through, for a quick look at its end. */
    page.roomateWorldStart = (atSeconds = 0) => {
      startedAt.current = performance.now() - atSeconds * 1000;
    };
    return () => {
      delete page.roomateWorldStart;
    };
  }, []);
  const curves = useMemo(() => {
    if (shot.move.kind !== 'keys') return null;
    const keys = shot.move.keys;
    return {
      keys,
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
  }, [shot]);
  const pos = useMemo(() => new Vector3(), []);
  const look = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  useFrame(({ camera, scene }) => {
    const t =
      startedAt.current === null
        ? 0
        : Math.min(shot.seconds, (performance.now() - startedAt.current) / 1000);
    const setFov = (fov: number): void => {
      if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - fov) > 1e-4) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    };
    if (curves !== null) {
      /* The keys fitted to the shot's length, so the move always lands as the shot ends. */
      const first = curves.keys[0]?.t ?? 0;
      const last = curves.keys[curves.keys.length - 1]?.t ?? shot.seconds;
      const at = along(curves.keys, first + ((last - first) * t) / shot.seconds);
      curves.lens.getPointAt(at.u, pos);
      curves.aim.getPointAt(at.u, look);
      camera.position.copy(pos);
      camera.lookAt(look);
      setFov(at.fov);
      return;
    }
    if (shot.move.kind === 'hold') return;
    /* A move from the page's own framing: until the start, the page frames; then it is caught once. */
    if (startedAt.current === null) return;
    if (from.current === null) {
      const dir = new Vector3();
      camera.getWorldDirection(dir);
      let pos0 = camera.position.clone();
      if (shot.move.kind === 'walk') {
        /* Where the page's camera looks (the player's spot): stand there at eye height, facing on. */
        const hit = new Raycaster(camera.position, dir, 0.3, 60)
          .intersectObjects(scene.children, true)
          .find((h) => h.object.visible);
        pos0 =
          hit === undefined ? camera.position.clone().addScaledVector(dir, 8) : hit.point.clone();
        pos0.y += shot.move.eye ?? 1.5;
        dir.y = 0;
        dir.normalize();
        pos0.addScaledVector(dir, -(shot.move.back ?? 0));
        dir.applyAxisAngle(up, ((shot.move.turn ?? 0) * Math.PI) / 180);
      }
      from.current = {
        pos: pos0,
        dir,
        fov: shot.move.kind === 'walk' ? 62 : camera instanceof PerspectiveCamera ? camera.fov : 50,
      };
    }
    const f = from.current;
    const u = ease(t / shot.seconds);
    const move = shot.move;
    if (move.kind === 'push') {
      const dir = f.dir.clone().applyAxisAngle(up, ((move.pan ?? 0) * Math.PI * u) / 180);
      pos.copy(f.pos).addScaledVector(f.dir, move.metres * u);
      pos.y += (move.rise ?? 0) * u;
      look.copy(pos).addScaledVector(dir, 20);
      look.y -= (move.rise ?? 0) * u * 0.5;
    } else if (move.kind === 'walk') {
      const dir = f.dir.clone().applyAxisAngle(up, ((move.pan ?? 0) * Math.PI * u) / 180);
      pos.copy(f.pos).addScaledVector(f.dir, move.metres * u);
      look.copy(pos).addScaledVector(dir, 10);
      look.y -= 1.2;
    } else if (move.kind === 'crane') {
      const focus = f.pos.clone().addScaledVector(f.dir, move.focus ?? 12);
      pos.copy(f.pos).addScaledVector(f.dir, -(move.back ?? 0) * u);
      pos.y += move.metres * u;
      look.copy(focus);
    } else if (move.kind === 'orbit') {
      const focus = f.pos.clone().addScaledVector(f.dir, move.focus);
      pos
        .copy(f.pos)
        .sub(focus)
        .applyAxisAngle(up, (move.degrees * Math.PI * u) / 180)
        .add(focus);
      look.copy(focus);
    }
    camera.position.copy(pos);
    camera.lookAt(look);
    setFov(f.fov);
  });
  return null;
}

export function WorldLens(): React.JSX.Element | null {
  const [shot, setShot] = useState<WorldShot | null>(() => {
    const handed = shotHanded();
    if (handed !== null) return handed;
    const id = worldShotAsked();
    return id === null ? null : (worldShot(id) ?? null);
  });
  const filmed = shot !== null;
  useEffect(() => {
    if (!filmed) return;
    const page = globalThis as Started;
    page.roomateWorldShot = setShot;
    page.roomateWorldCovered = () => {
      const { curtainUp, veilUp } = useWorldLoad.getState();
      return curtainUp || veilUp;
    };
    return () => {
      delete page.roomateWorldCovered;
      delete page.roomateWorldShot;
    };
  }, [filmed]);
  if (stillAsked()) {
    return (
      <Suspense fallback={null}>
        <StillStage />
      </Suspense>
    );
  }
  /* A `hold` leaves the camera to the page: the game's own, or a set's. */
  return shot === null ? null : <Lens key={shot.id} shot={shot} />;
}
