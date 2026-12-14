/**
 * The Tailway in the real game: a stop at each of the Loop's kerbs on
 * Market Row, with a lit departure panel that reads the network's own board
 * on the game's clock.
 *
 * Each stop is a slim steel pole on the kerb line with the route flag (a
 * bus pictogram and the line's letter) and a two-sided dot-matrix panel in
 * large dots, facing the road and tipped back, so it reads from the kerb
 * and from the street's default camera at 844x390. The panel redraws once a sim minute from `tailwayDeparturesAt`, so
 * what a player reads at Block Gate is exactly when the coach comes.
 *
 * Shelters, seats and the coach itself pulling in are queue item Q7.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { LOOP_ROUTE, RIVERSIDE_CENTRAL, TAILWAY_STOP_WAITS, tailwayLine } from '@roomate/content';
import { tailwayDeparturesAt } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { drawKerbBoard, kerbBoardSurface, routeFlagTexture } from './signTextures.ts';

const ROWS = 3;
/** Wide enough to read from the street's default camera (coordinator, 14 Dec). */
const PANEL_WIDTH = 1.9;
const POLE_HEIGHT = 3.5;
const DAY = 1440;
/** Tipped back towards the camera above the street, radians. */
const PANEL_TILT = -0.22;

/** The game's clock as an absolute sim minute. */
function nowMinute(): number {
  const clock = useGameStore.getState().clock;
  return clock.day * DAY + clock.minuteOfDay;
}

interface KerbBoardProps {
  readonly stopId: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  /** Which way the panel faces: the road, where the coach comes from and the camera looks. */
  readonly facing: number;
  readonly materials: {
    readonly pole: MeshStandardMaterial;
    readonly flag: MeshBasicMaterial | null;
  };
}

function KerbBoard({ stopId, name, x, z, facing, materials }: KerbBoardProps): React.JSX.Element | null {
  const surface = useMemo(() => kerbBoardSurface(ROWS), []);
  const shown = useRef(Number.NaN);
  useFrame(() => {
    if (surface === null) return;
    const minute = nowMinute();
    if (Math.floor(minute) === shown.current) return;
    shown.current = Math.floor(minute);
    const board = tailwayDeparturesAt(stopId, minute, ROWS);
    drawKerbBoard(surface.canvas, board, name, ROWS);
    surface.map.needsUpdate = true;
  });
  const panel = useMemo(
    () =>
      surface === null ? null : new MeshBasicMaterial({ map: surface.map, toneMapped: false }),
    [surface],
  );
  if (panel === null) return null;
  const height = PANEL_WIDTH / (surface?.aspect ?? 2);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, POLE_HEIGHT / 2, 0]} material={materials.pole}>
        <cylinderGeometry args={[0.045, 0.05, POLE_HEIGHT, 12]} />
      </mesh>
      {materials.flag !== null && (
        <mesh
          position={[0, POLE_HEIGHT - 0.22, 0]}
          rotation={[0, facing, 0]}
          material={materials.flag}
        >
          <planeGeometry args={[0.5, 0.5]} />
        </mesh>
      )}
      {/*
        The panel, two-sided, facing the road and tipped back a little, so it
        reads from the kerb and from the street's own camera above.
      */}
      <group position={[0, 2.15, 0]} rotation={[PANEL_TILT, facing, 0, 'YXZ']}>
        <mesh material={materials.pole}>
          <boxGeometry args={[PANEL_WIDTH + 0.08, height + 0.08, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.032]} material={panel}>
          <planeGeometry args={[PANEL_WIDTH, height]} />
        </mesh>
        <mesh position={[0, 0, -0.032]} rotation={[0, Math.PI, 0]} material={panel}>
          <planeGeometry args={[PANEL_WIDTH, height]} />
        </mesh>
      </group>
    </group>
  );
}

/** Every Loop kerb on Market Row, with its live panel. */
export function KerbBoards(): React.JSX.Element {
  const materials = useMemo(() => {
    const line = tailwayLine('loop');
    const map = routeFlagTexture('L', line?.colour ?? RIVERSIDE_CENTRAL.colours.signBlue);
    return {
      pole: new MeshStandardMaterial({ color: '#2b2e33', roughness: 0.45, metalness: 0.6 }),
      flag:
        map === null ? null : new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide }),
    };
  }, []);
  return (
    <group>
      {LOOP_ROUTE.stops.map((kerb) => (
        <KerbBoard
          key={kerb.id}
          stopId={kerb.id}
          name={kerb.name}
          x={kerb.x}
          z={kerb.z}
          facing={TAILWAY_STOP_WAITS.find((wait) => wait.stopId === kerb.id)?.facing ?? 0}
          materials={materials}
        />
      ))}
    </group>
  );
}
