/**
 * Dev only: raccoons playing authored clips side by side, full body.
 *
 * `?clips=<character>[&only=a,b][&cols=n]` puts one raccoon in a row of
 * clips (`only` also takes `idle`, `walk`, `run` and `sit`, the gaits and the
 * seat he plays from his own speed and action); `?clips=all&clip=<name>` puts the cast in one clip. With `&step`
 * the clock is the page's, not the wall's: `window.roomateStep(seconds)`
 * advances every raccoon by that much in thirtieths of a second, so a
 * screenshot or a capture is the same frame every time.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { MeshBasicMaterial } from 'three';
import {
  AUTHORED_CLIPS,
  EXPRESSIONS,
  FACE_RIGS,
  MOVEMENT,
  type AuthoredClip,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { Stepper } from './Stepper.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';

interface Cell {
  readonly characterId: CharacterId;
  /** Null stands him in his own idle. */
  readonly clip: AuthoredClip | null;
  readonly label: string;
  /** The feeling he wears, so its posture shows (`&moods=`). */
  readonly expression?: Expression;
  /** Metres a second on the spot, for a gait cell. */
  readonly speed?: number;
  /** Sat down, for the seat cell. */
  readonly sit?: boolean;
}

/** Cells that are not clips but what the rig plays from speed and action, in the order they line up. */
const GAITS: Readonly<Record<string, Omit<Cell, 'characterId'>>> = {
  idle: { clip: null, label: 'idle' },
  walk: { clip: null, label: 'walk', speed: MOVEMENT.walkSpeed },
  run: { clip: null, label: 'run', speed: MOVEMENT.runSpeed },
  sit: { clip: null, label: 'sit', sit: true },
};

const SPACING = 1.05;
const ROW_GAP = 1.5;

function Body({
  cell,
  x,
  z,
}: {
  readonly cell: Cell;
  readonly x: number;
  readonly z: number;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x,
    z,
    /* A feeling's posture reads in profile, so a mood cell turns side-on. */
    facing: cell.expression === undefined ? 0 : Math.PI / 2,
    speed: cell.speed ?? 0,
    onTheSpot: cell.speed !== undefined,
    action: cell.sit === true ? 'sit' : null,
    clip: cell.clip,
    aboard: true,
    expression: cell.expression ?? null,
  });
  return <CharacterRig characterId={cell.characterId} motion={motion} />;
}

function Framing({
  cols,
  rows,
  turn,
}: {
  readonly cols: number;
  readonly rows: number;
  readonly turn: number;
}): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const wide = cols * SPACING;
    const tall = rows * ROW_GAP;
    const aspect = size.width / Math.max(1, size.height);
    const fov = (26 * Math.PI) / 180;
    const fit = Math.max(tall, wide / aspect) * 0.55;
    const distance = fit / Math.tan(fov / 2) + 0.6;
    const midY = CHARACTER_HEIGHT_M * 0.5;
    const midZ = ((rows - 1) * ROW_GAP) / 2;
    camera.position.set(
      Math.sin(turn) * distance,
      midY + distance * 0.18,
      midZ + Math.cos(turn) * distance,
    );
    camera.lookAt(0, midY, midZ);
  }, [camera, size, cols, rows, turn]);
  return null;
}

/** Draws the whole scene in one flat black, for judging a pose as a shape. */
function Silhouette(): null {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const ink = new MeshBasicMaterial({ color: '#000000' });
    scene.overrideMaterial = ink;
    return () => {
      scene.overrideMaterial = null;
      ink.dispose();
    };
  }, [scene]);
  return null;
}

export function ClipSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const who = query.get('clips') ?? 'billpayer';
  const stepped = query.has('step');
  /* `&silhouette` draws every body flat black on white: posture has to read as a shape. */
  const silhouette = query.has('silhouette');
  const turn = (Number(query.get('turn') ?? '0') * Math.PI) / 180;
  const cells = useMemo<Cell[]>(() => {
    const ids = Object.keys(FACE_RIGS) as CharacterId[];
    if (who === 'all') {
      /* `&clip=idle` stands the cast at rest, as the game draws them when nothing is asked of them. */
      const named = query.get('clip');
      const clip = named === 'idle' ? null : (AUTHORED_CLIPS.find((c) => c === named) ?? 'talk');
      /* `&cast=a,b,c` picks who, in that order. */
      const cast = query.get('cast')?.split(',');
      const picked =
        cast === undefined ? ids : cast.flatMap((id) => ids.find((c) => c === id) ?? []);
      return picked.map((id) => ({ characterId: id, clip, label: id }));
    }
    const id = ids.find((c) => c === who) ?? 'billpayer';
    const moods = query.get('moods');
    if (moods !== null) {
      const wanted = moods === 'all' ? EXPRESSIONS : moods.split(',');
      return EXPRESSIONS.filter((e) => wanted.includes(e)).map((expression) => ({
        characterId: id,
        clip: null,
        label: expression,
        expression,
      }));
    }
    const only = query.get('only');
    const list =
      only === null ? AUTHORED_CLIPS : AUTHORED_CLIPS.filter((c) => only.split(',').includes(c));
    const gaits = (only?.split(',') ?? []).flatMap((name) => {
      const gait = GAITS[name];
      return gait ? [{ characterId: id, ...gait }] : [];
    });
    return [...gaits, ...list.map((clip) => ({ characterId: id, clip, label: clip }))];
  }, [who, query]);
  const cols = Number(query.get('cols') ?? '') || Math.min(cells.length, 6);
  const rows = Math.ceil(cells.length / cols);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas
        camera={{ fov: 26, near: 0.1, far: 80 }}
        dpr={[1, 2]}
        shadows="percentage"
        frameloop={stepped ? 'never' : 'always'}
      >
        <color attach="background" args={[silhouette ? '#ffffff' : '#efe6da']} />
        <StudioLights />
        <Framing cols={cols} rows={rows} turn={turn} />
        {stepped ? <Stepper /> : null}
        {silhouette ? (
          <Silhouette />
        ) : (
          <mesh rotation-x={-Math.PI / 2} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <meshStandardMaterial color="#e4d6c4" roughness={0.9} />
          </mesh>
        )}
        <Suspense fallback={null}>
          {cells.map((cell, i) => (
            <Body
              key={`${cell.characterId}-${cell.clip}-${String(i)}`}
              cell={cell}
              x={((i % cols) - (cols - 1) / 2) * SPACING}
              z={Math.floor(i / cols) * ROW_GAP}
            />
          ))}
        </Suspense>
      </Canvas>
      {query.has('labels') ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: `repeat(${String(cols)}, 1fr)`,
            gridTemplateRows: `repeat(${String(rows)}, 1fr)`,
            pointerEvents: 'none',
            font: '600 13px system-ui',
            color: '#4a3a52',
          }}
        >
          {cells.map((cell, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: 4,
              }}
            >
              {cell.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
