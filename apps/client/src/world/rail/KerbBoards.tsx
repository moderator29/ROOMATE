/**
 * The Tailway in the real game: a stop at each of the Loop's kerbs on
 * Market Row, with a lit departure panel that reads the network's own board
 * on the game's clock.
 *
 * Each stop is a slim steel pole on the kerb line with the route flag (a
 * bus pictogram and the line's letter) and a two-sided dot-matrix panel
 * turned along the pavement, so it is read walking up and never blocks the
 * way. The panel redraws once a sim minute from `tailwayDeparturesAt`, when
 * he is near enough to read it and never two in one frame, so
 * what a player reads at Block Gate is exactly when the coach comes.
 *
 * All the steel is one draw call and all the flags another; a panel, which
 * says something of its own, is one.
 *
 * Shelters, seats and the coach itself pulling in are queue item Q7.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { LOOP_ROUTE, RIVERSIDE_CENTRAL, tailwayLine } from '@roomate/content';
import { clockAt, tailwayDeparturesAt } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { flagsOf, KERB_BOARD_ROWS as ROWS, panelFaces, postsOf } from './kerbPosts.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { boardSurface, drawBoard, routeFlagTexture } from './signTextures.ts';

const DAY = 1440;
/** Past this, in metres, a panel a little over a metre wide is a few pixels: it keeps what it last said. */
const READABLE_M = 40;
/** The frame a panel was last drawn in: each takes a few milliseconds, and there are several. */
let drawnIn = -1;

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
}

function KerbBoard({ stopId, name, x, z }: KerbBoardProps): React.JSX.Element | null {
  const surface = useMemo(() => boardSurface(ROWS), []);
  const shown = useRef(Number.NaN);
  useFrame(({ camera, gl }) => {
    if (surface === null) return;
    const minute = nowMinute();
    if (Math.floor(minute) === shown.current) return;
    const far = Math.hypot(camera.position.x - x, camera.position.z - z) > READABLE_M;
    if ((far && !Number.isNaN(shown.current)) || drawnIn === gl.info.render.frame) return;
    drawnIn = gl.info.render.frame;
    shown.current = Math.floor(minute);
    const board = tailwayDeparturesAt(stopId, minute, ROWS);
    drawBoard(surface.canvas, board, name, clockAt(minute), ROWS);
    surface.map.needsUpdate = true;
  });
  const panel = useMemo(
    () =>
      surface === null ? null : new MeshBasicMaterial({ map: surface.map, toneMapped: false }),
    [surface],
  );
  const faces = useMemo(() => panelFaces(), []);
  const mine = useMemo(() => ({ faces, panel, surface }), [faces, panel, surface]);
  useReleased(mine, (gone) => {
    gone.faces.dispose();
    gone.panel?.dispose();
    gone.surface?.map.dispose();
  });
  if (panel === null) return null;
  return <mesh position={[x, 0, z]} geometry={faces} material={panel} />;
}

/** Every Loop kerb on Market Row, with its live panel. */
export function KerbBoards(): React.JSX.Element {
  const made = useMemo(() => {
    const line = tailwayLine('loop');
    const map = routeFlagTexture('L', line?.colour ?? RIVERSIDE_CENTRAL.colours.signBlue);
    return {
      steel: postsOf(LOOP_ROUTE.stops),
      flags: flagsOf(LOOP_ROUTE.stops),
      pole: new MeshStandardMaterial({ color: '#2b2e33', roughness: 0.45, metalness: 0.6 }),
      flag:
        map === null ? null : new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide }),
    };
  }, []);
  useReleased(made, (gone) => {
    gone.steel.dispose();
    gone.flags.dispose();
    gone.pole.dispose();
    gone.flag?.map?.dispose();
    gone.flag?.dispose();
  });
  return (
    <group>
      <mesh geometry={made.steel} material={made.pole} />
      {made.flag !== null && <mesh geometry={made.flags} material={made.flag} />}
      {LOOP_ROUTE.stops.map((kerb) => (
        <KerbBoard key={kerb.id} stopId={kerb.id} name={kerb.name} x={kerb.x} z={kerb.z} />
      ))}
    </group>
  );
}
