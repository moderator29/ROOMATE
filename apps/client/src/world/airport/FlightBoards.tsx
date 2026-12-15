/**
 * The terminal's live flight boards: the departures and arrivals boards on
 * the hall wall and the airside, and a screen over each gate desk.
 *
 * Each board prop is a lit face; this lays a split-flap screen over it,
 * read off the timetable at the sim minute (`boardRows.ts`), with the
 * player's booked flight picked out in gold. Rows flip when their status
 * changes, the boards page through their rows, the heading clock ticks with
 * the sim clock, and boarding rows blink.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Mesh } from 'three';
import {
  AIRPORT_ARRIVALS_BOARD_ID,
  AIRPORT_COLOURS,
  AIRPORT_COPY,
  AIRPORT_GATES,
  CUTAWAY,
  FLIGHTS,
  RIVERSIDE_INTL,
  clockLabel,
  type InteriorObjectDef,
} from '@roomate/content';
import { useFlight } from '../../state/flight.ts';
import { cutaway } from '../../scene/props/materials.ts';
import { inCutaway } from './inCutaway.ts';
import {
  ARRIVAL_COLUMNS,
  DEPARTURE_COLUMNS,
  arrivalRows,
  departureRows,
  gateScreen,
  type GateScreen,
  type RowTone,
} from './boardRows.ts';
import { FlapBoard, type FlapPalette } from './flapBoard.ts';

const C = AIRPORT_COLOURS;
const BOARDS = RIVERSIDE_INTL.objects.filter((o) => o.kind === 'departures-board');
const DEG = Math.PI / 180;
/** Canvas pixels per metre of board. */
const PX = 360;

const TONES: Readonly<Record<RowTone, string>> = {
  go: C.gateGo,
  wait: C.boardText,
  stop: C.hopscotchCoral,
  gone: '#7d8794',
};

const PALETTE: FlapPalette = {
  face: '#0d1117',
  flap: '#1d232b',
  flapEdge: '#07090c',
  heading: C.boardText,
  text: '#efece4',
  dim: '#7d8794',
  mine: 'rgba(233, 185, 73, 0.24)',
  tones: TONES,
};

/** The gate screens hang over each desk, facing the seats. */
const GATE_SCREEN = { width: 1.5, height: 0.86, y: 2.5, back: 0.25 } as const;

/** A canvas texture the size of a screen, disposed with it. */
function useScreen(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; texture: CanvasTexture } {
  const made = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * PX);
    canvas.height = Math.round(height * PX);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return { canvas, texture };
  }, [width, height]);
  useEffect(() => () => made.texture.dispose(), [made]);
  return made;
}

/** Hide a screen while it stands between the camera and the player, as its board prop does. */
function useCutaway(
  points: readonly { x: number; y: number; z: number }[],
): React.RefObject<Mesh | null> {
  const screen = useRef<Mesh>(null);
  useFrame(() => {
    const mesh = screen.current;
    if (mesh === null) return;
    const cone = {
      camera: cutaway.uCutCamera.value,
      focus: cutaway.uCutFocus.value,
      radius: cutaway.uCutRadius.value,
      clearance: cutaway.uCutClearance.value,
      flare: CUTAWAY.nearFlare,
    };
    mesh.visible = !points.some((p) => inCutaway(p.x, p.y, p.z, cone));
  });
  return screen;
}

function Board({
  board,
  minute,
  mine,
}: {
  readonly board: InteriorObjectDef;
  readonly minute: () => number;
  readonly mine: string | null;
}): React.JSX.Element {
  const arrivals = board.id === AIRPORT_ARRIVALS_BOARD_ID;
  const { canvas, texture } = useScreen(board.width, board.height);
  const flaps = useMemo(
    () =>
      new FlapBoard(
        canvas,
        arrivals ? ARRIVAL_COLUMNS : DEPARTURE_COLUMNS,
        FLIGHTS.boardRows,
        PALETTE,
      ),
    [canvas, arrivals],
  );
  const shown = useRef({ minute: Number.NaN, mine: null as string | null });

  useFrame(({ clock }) => {
    const now = Math.floor(minute());
    const seconds = clock.elapsedTime;
    if (now !== shown.current.minute || mine !== shown.current.mine) {
      shown.current = { minute: now, mine };
      flaps.setRows(
        arrivals ? arrivalRows(now) : departureRows(now, mine),
        arrivals ? AIRPORT_COPY.arrivalsTitle : AIRPORT_COPY.boardTitle,
        clockLabel(now),
        seconds,
      );
    }
    if (flaps.draw(seconds)) texture.needsUpdate = true;
  });

  const screen = useCutaway(
    useMemo(() => {
      const turn = board.rotation * DEG;
      const y = (board.elevation ?? 0) + board.height / 2;
      return [-0.5, 0, 0.5].map((k) => ({
        x: board.x + Math.cos(turn) * board.width * k,
        y,
        z: board.z - Math.sin(turn) * board.width * k,
      }));
    }, [board]),
  );

  return (
    <group
      position={[board.x, board.elevation ?? 0, board.z]}
      rotation={[0, board.rotation * DEG, 0]}
    >
      <mesh ref={screen} position={[0, board.height / 2, 0.058]}>
        <planeGeometry args={[board.width * 0.98, board.height * 0.96]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function paintGate(
  canvas: HTMLCanvasElement,
  screen: GateScreen,
  clock: string,
  blinkOn: boolean,
): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  const T = AIRPORT_COPY.gateScreen;
  g.fillStyle = PALETTE.face;
  g.fillRect(0, 0, w, h);
  const band = h * 0.26;
  g.fillStyle = screen.mine ? C.banditGold : PALETTE.flap;
  g.fillRect(0, 0, w, band);
  g.textBaseline = 'middle';
  g.fillStyle = screen.mine ? PALETTE.face : C.boardText;
  g.font = `800 ${Math.round(band * 0.6)}px system-ui, sans-serif`;
  g.fillText(`${T.gate} ${screen.gate}`, w * 0.05, band / 2);
  g.textAlign = 'right';
  g.font = `700 ${Math.round(band * 0.46)}px system-ui, sans-serif`;
  g.fillText(screen.mine ? T.yours : clock, w * 0.95, band / 2);
  g.textAlign = 'left';
  g.fillStyle = PALETTE.dim;
  g.font = `700 ${Math.round(h * 0.075)}px system-ui, sans-serif`;
  g.fillText(T.next.toUpperCase(), w * 0.05, band + h * 0.09);
  g.fillStyle = PALETTE.text;
  g.font = `800 ${Math.round(h * 0.15)}px system-ui, sans-serif`;
  g.fillText(screen.to, w * 0.05, band + h * 0.24);
  g.fillStyle = C.lumenLine;
  g.font = `700 ${Math.round(h * 0.1)}px system-ui, sans-serif`;
  g.fillText(screen.flight, w * 0.05, band + h * 0.4);
  g.textAlign = 'right';
  g.fillStyle = PALETTE.text;
  g.font = `800 ${Math.round(h * 0.15)}px ui-monospace, monospace`;
  g.fillText(screen.time, w * 0.95, band + h * 0.24);
  g.textAlign = 'left';
  if (screen.status !== '') {
    const pill = h * 0.15;
    const top = h - pill - h * 0.06;
    g.fillStyle = TONES[screen.tone];
    g.globalAlpha = blinkOn || screen.tone !== 'go' ? 1 : 0.45;
    g.beginPath();
    g.roundRect(w * 0.05, top, w * 0.9, pill, pill / 2);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = PALETTE.face;
    g.font = `800 ${Math.round(pill * 0.62)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(screen.status.toUpperCase(), w / 2, top + pill / 2);
    g.textAlign = 'left';
  }
}

function GateScreenMesh({
  gate,
  desk,
  minute,
  mine,
}: {
  readonly gate: string;
  readonly desk: InteriorObjectDef;
  readonly minute: () => number;
  readonly mine: string | null;
}): React.JSX.Element {
  const { canvas, texture } = useScreen(GATE_SCREEN.width, GATE_SCREEN.height);
  const shown = useRef({ key: '', blink: false });
  useFrame(({ clock }) => {
    const now = Math.floor(minute());
    const screen = gateScreen(gate, now, mine);
    const blinkOn = Math.floor(clock.elapsedTime / 0.8) % 2 === 0;
    const key = `${now}|${screen.status}|${screen.flight}|${String(screen.mine)}`;
    if (key === shown.current.key && blinkOn === shown.current.blink) return;
    shown.current = { key, blink: blinkOn };
    paintGate(canvas, screen, clockLabel(now), blinkOn);
    texture.needsUpdate = true;
  });
  const x = desk.x;
  const z = desk.z - GATE_SCREEN.back;
  const screen = useCutaway(useMemo(() => [{ x, y: GATE_SCREEN.y, z }], [x, z]));
  const W = GATE_SCREEN.width;
  const H = GATE_SCREEN.height;
  return (
    <group position={[x, GATE_SCREEN.y, z]}>
      {/* The bezel and the two rods it hangs from. */}
      <mesh position={[0, 0, -0.03]} castShadow>
        <boxGeometry args={[W + 0.08, H + 0.08, 0.05]} />
        <meshStandardMaterial color="#1b1e22" metalness={0.5} roughness={0.35} />
      </mesh>
      {[-W * 0.35, W * 0.35].map((dx) => (
        <mesh key={dx} position={[dx, H / 2 + 0.5, -0.03]}>
          <cylinderGeometry args={[0.012, 0.012, 1, 6]} />
          <meshStandardMaterial color="#9aa1a8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh ref={screen} position={[0, 0, 0.0]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

const DESKS = AIRPORT_GATES.flatMap(({ gate, deskId }) => {
  const desk = RIVERSIDE_INTL.objects.find((o) => o.id === deskId);
  return desk === undefined ? [] : [{ gate, desk }];
});

/** Every flight board and gate screen in the terminal, read at the sim minute. */
export function FlightBoards({ minute }: { readonly minute: () => number }): React.JSX.Element {
  const mine = useFlight((s) => s.ticket?.flightId ?? null);
  return (
    <>
      {BOARDS.map((board) => (
        <Board key={board.id} board={board} minute={minute} mine={mine} />
      ))}
      {DESKS.map(({ gate, desk }) => (
        <GateScreenMesh key={gate} gate={gate} desk={desk} minute={minute} mine={mine} />
      ))}
    </>
  );
}
