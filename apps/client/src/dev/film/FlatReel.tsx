/**
 * A reel on a directed set: Flat 3B (or a shop) with the cast on their marks,
 * the camera following the player, and the game's interface over it.
 */

import { useCallback, useEffect, useMemo } from 'react';
import {
  DAY_HOME,
  FLAT_3B,
  NIGHT_HOME,
  type DirectedScene,
  type InteriorDef,
  type ReelScript,
} from '@roomate/content';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { ContainerContents } from '../../scene/things/ContainerContents.tsx';
import {
  DirectedStage,
  directorAzimuth,
  sceneClock,
  type SceneClock,
  type StageActing,
} from '../../comedy/directed/DirectedStage.tsx';
import { positionAt } from '../../comedy/directed/stager.ts';
import { FilmInterface } from './FilmInterface.tsx';
import type { Tilt } from './thumbs.ts';
import styles from './film.module.css';

/** How hard the thumb pushes while he walks: past the run threshold is a sprint. */
const WALK_TILT = 0.62;

/**
 * Which way the stick points to walk him the way the blocking walks him, as
 * the camera sees it: screen up is away from the lens.
 */
export function tiltFor(scene: DirectedScene, player: string, time: number): Tilt | null {
  const blocking = scene.cast.find((member) => member.id === player)?.blocking;
  if (blocking === undefined) return null;
  const [ax, az] = positionAt(blocking, time - 0.08);
  const [bx, bz] = positionAt(blocking, time + 0.08);
  const vx = bx - ax;
  const vz = bz - az;
  const speed = Math.hypot(vx, vz);
  if (speed < 1e-4) return [0, 0];
  const a = directorAzimuth.current;
  const right = vx * Math.cos(a) - vz * Math.sin(a);
  const away = -vx * Math.sin(a) - vz * Math.cos(a);
  return [(right / speed) * WALK_TILT, (-away / speed) * WALK_TILT];
}

export interface FlatReelProps {
  readonly scene: DirectedScene;
  readonly script: ReelScript;
  readonly seconds: number;
  readonly night: boolean;
  readonly interior?: InteriorDef;
  readonly children?: React.ReactNode;
  /**
   * A clock of the reel's own, shown to the capture script and read by the
   * interface, when the scene clock is driven from it (a held freeze).
   */
  readonly clock?: SceneClock;
  /** Inside the canvas: whatever drives the scene clock from `clock`. */
  readonly inStage?: React.ReactNode;
  /** Over the interface, never stepped back by a close-up: the answers. */
  readonly over?: React.ReactNode;
  /** Lines as bubbles; a film with captions leaves them out. */
  readonly bubbles?: boolean;
  /** Each raccoon's motion, last thing every frame: a film's lip flap. */
  readonly acting?: StageActing;
}

export function FlatReel({
  scene,
  script,
  seconds,
  night,
  interior = FLAT_3B,
  children,
  clock = sceneClock,
  inStage,
  over,
  bubbles = true,
  acting,
}: FlatReelProps): React.JSX.Element {
  useEffect(() => {
    window.__styleFrame = clock;
    return () => {
      delete window.__styleFrame;
    };
  }, [clock]);
  const set = useMemo(
    () => ({
      ...interior,
      objects: interior.objects.filter((object) => !scene.struck.includes(object.id)),
    }),
    [interior, scene.struck],
  );
  const room = useMemo(
    () => ({ ...set, objects: [...set.objects, ...scene.dressing] }),
    [set, scene.dressing],
  );
  const time = useCallback(() => clock.time, [clock]);
  const tilt = useCallback(
    () => tiltFor(scene, script.player, sceneClock.time),
    [scene, script.player],
  );
  return (
    <div className={styles.screen} data-testid="film-reel">
      <HouseScene
        director
        hours={scene.hour}
        interior={set}
        extras={scene.dressing}
        homeLight={night ? NIGHT_HOME : DAY_HOME}
        outside="street"
      >
        {inStage}
        <DirectedStage
          scene={scene}
          room={room}
          driven={inStage !== undefined}
          bubbles={bubbles}
          {...(acting === undefined ? {} : { acting })}
        />
        <ContainerContents objects={set.objects} chillerStock={scene.fridge} />
      </HouseScene>
      <FilmInterface script={script} seconds={seconds} time={time} tilt={tilt}>
        {children}
      </FilmInterface>
      {over}
    </div>
  );
}
