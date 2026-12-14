/**
 * The terminal's departures boards, showing the real departures.
 *
 * Each board prop is a lit navy face; this lays a painted screen over it with
 * the rows `boardRows` reads off the schedule, repainted once a sim minute.
 * The text is the game's own: carrier names and destinations that exist in
 * `content/flight`, times on the sim clock.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Mesh } from 'three';
import { AIRPORT_COLOURS, CUTAWAY, RIVERSIDE_INTL, type InteriorObjectDef } from '@roomate/content';
import { cutaway } from '../../scene/props/materials.ts';
import { inCutaway } from './inCutaway.ts';
import { boardRows, type BoardRow } from './boardRows.ts';

const C = AIRPORT_COLOURS;
const BOARDS = RIVERSIDE_INTL.objects.filter((o) => o.kind === 'departures-board');
const DEG = Math.PI / 180;
/** Canvas pixels per metre of board. */
const PX = 360;
const TONE: Readonly<Record<BoardRow['tone'], string>> = {
  go: C.gateGo,
  wait: C.boardText,
  stop: C.hopscotchCoral,
};

function paint(canvas: HTMLCanvasElement, rows: readonly BoardRow[], title: string): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const { width: w, height: h } = canvas;
  g.fillStyle = C.boardFace;
  g.fillRect(0, 0, w, h);
  const head = h * 0.16;
  g.fillStyle = C.boardRow;
  g.fillRect(0, 0, w, head);
  g.fillStyle = C.boardText;
  g.font = `800 ${Math.round(head * 0.56)}px system-ui, sans-serif`;
  g.textBaseline = 'middle';
  g.fillText(title, w * 0.03, head / 2);
  const pitch = (h - head) / 6;
  const font = Math.round(pitch * 0.42);
  rows.forEach((row, i) => {
    const y = head + pitch * (i + 0.5);
    if (i % 2 === 1) {
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(0, y - pitch / 2, w, pitch);
    }
    g.font = `700 ${font}px system-ui, sans-serif`;
    g.fillStyle = C.boardText;
    g.fillText(row.time, w * 0.03, y);
    g.fillStyle = '#ffffff';
    g.fillText(row.to, w * 0.17, y);
    g.fillStyle = C.lumenLine;
    g.fillText(row.flight, w * 0.42, y);
    g.fillStyle = '#ffffff';
    g.fillText(row.gate, w * 0.67, y);
    g.fillStyle = TONE[row.tone];
    g.fillText(row.status, w * 0.74, y);
  });
}

function Board({
  board,
  rows,
}: {
  readonly board: InteriorObjectDef;
  readonly rows: readonly BoardRow[];
}): React.JSX.Element {
  const canvas = useMemo(() => {
    const made = document.createElement('canvas');
    made.width = Math.round(board.width * PX);
    made.height = Math.round(board.height * PX);
    return made;
  }, [board]);
  const texture = useMemo(() => {
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 4;
    return made;
  }, [canvas]);

  useEffect(() => {
    paint(canvas, rows, 'Departures');
    texture.needsUpdate = true;
  }, [canvas, rows, texture]);

  useEffect(
    () => () => {
      texture.dispose();
    },
    [texture],
  );

  /* The board dissolves when it stands between the camera and the player;
     its screen goes with it, measured at the middle and both ends. */
  const screen = useRef<Mesh>(null);
  const probes = useMemo(() => {
    const turn = board.rotation * DEG;
    const y = (board.elevation ?? 0) + board.height / 2;
    return [-0.5, 0, 0.5].map((k) => ({
      x: board.x + Math.cos(turn) * board.width * k,
      y,
      z: board.z - Math.sin(turn) * board.width * k,
    }));
  }, [board]);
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
    mesh.visible = !probes.some((p) => inCutaway(p.x, p.y, p.z, cone));
  });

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

/** Every departures board in the terminal, at this sim minute. */
export function DeparturesBoards({ now }: { readonly now: number }): React.JSX.Element {
  const rows = useMemo(() => boardRows(now), [now]);
  return (
    <>
      {BOARDS.map((board) => (
        <Board key={board.id} board={board} rows={rows} />
      ))}
    </>
  );
}
