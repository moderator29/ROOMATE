/**
 * Dev only: `?film=1&reel=room&room=<id>&corner=<0-3>&hour=<h>` frames one
 * room of Flat 3B from one of its corners, at eye height, empty of raccoons.
 * `&view=<town|boulevard|duplex-row|villas>&storey=<n>` changes what its
 * windows look out on, for the window-view stills.
 *
 * It is how the showcase's before-and-after stills are taken: the same
 * room, the same lens, the same hour, so the only thing that changes
 * between two stills is the room itself.
 */

import { useEffect, useMemo } from 'react';
import {
  DAY_HOME,
  DEAD_OF_NIGHT_HOME,
  FLAT_3B,
  NIGHT_HOME,
  type DirectedScene,
  type SettingView,
  type ShotKey,
} from '@roomate/content';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { ContainerContents } from '../../scene/things/ContainerContents.tsx';
import { DirectedStage, sceneClock } from '../../comedy/directed/DirectedStage.tsx';
import styles from './film.module.css';

const INSET = 0.3;
const EYE = 1.7;
const LOOK = 0.85;
const DEG = 180 / Math.PI;

/** A shot from one corner of a room towards its middle. */
export function cornerShot(
  x: readonly [number, number],
  z: readonly [number, number],
  corner: number,
): ShotKey {
  const cx = corner === 0 || corner === 3 ? x[0] + INSET : x[1] - INSET;
  const cz = corner < 2 ? z[0] + INSET : z[1] - INSET;
  const tx = (x[0] + x[1]) / 2;
  const tz = (z[0] + z[1]) / 2;
  const flat = Math.hypot(cx - tx, cz - tz);
  return {
    t: 0,
    target: [tx, LOOK, tz],
    azimuth: Math.atan2(cx - tx, cz - tz) * DEG,
    pitch: Math.atan2(EYE - LOOK, flat) * DEG,
    distance: Math.hypot(flat, EYE - LOOK),
  };
}

export function RoomStill(): React.JSX.Element {
  const query = new URLSearchParams(window.location.search);
  const roomId = query.get('room') ?? 'living';
  const corner = Number(query.get('corner') ?? '0') % 4;
  const hour = Number(query.get('hour') ?? '8.5');
  const view = query.get('view') as SettingView | null;
  const storey = query.get('storey');
  const outsideSetting = useMemo(
    () => ({
      ...(view === null ? {} : { view }),
      ...(storey === null ? {} : { storey: Number(storey) }),
    }),
    [view, storey],
  );
  const room = FLAT_3B.rooms.find((one) => one.id === roomId) ?? FLAT_3B.rooms[0];
  const scene = useMemo<DirectedScene>(
    () => ({
      id: `room-${roomId}`,
      title: room?.name ?? roomId,
      scenarios: [],
      seconds: 10,
      hour,
      cast: [],
      lines: [],
      doors: [],
      props: [],
      fridge: [],
      dressing: [],
      struck: [],
      camera: room === undefined ? [] : [cornerShot(room.x, room.z, corner)],
    }),
    [room, roomId, corner, hour],
  );
  useEffect(() => {
    window.__styleFrame = sceneClock;
    return () => {
      delete window.__styleFrame;
    };
  }, []);
  const night = hour < 6 || hour >= 20;
  return (
    <div className={styles.screen} data-testid="room-still">
      <HouseScene
        director
        hours={hour}
        interior={FLAT_3B}
        extras={[]}
        homeLight={hour >= 1 && hour < 5 ? DEAD_OF_NIGHT_HOME : night ? NIGHT_HOME : DAY_HOME}
        outside="street"
        outsideSetting={outsideSetting}
      >
        <DirectedStage scene={scene} objects={FLAT_3B.objects} />
        <ContainerContents objects={FLAT_3B.objects} chillerStock={[]} />
      </HouseScene>
    </div>
  );
}
